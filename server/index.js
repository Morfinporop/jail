import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { Pool } from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: false,
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.use(cors({ origin: '*' }));
app.use(express.json());

// Health check - place it BEFORE static files to ensure it's always fast
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve static files from dist
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// PostgreSQL connection
let pool = null;

if (process.env.DATABASE_URL) {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000, // Don't block forever
    });
    console.log('✅ PostgreSQL pool created');
  } catch (err) {
    console.error('❌ PostgreSQL connection error:', err.message);
    pool = null;
  }
} else {
  console.log('⚠️ No DATABASE_URL - running without database');
}

// Initialize database tables
async function initDB() {
  if (!pool) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        secret_code VARCHAR(6) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id SERIAL PRIMARY KEY,
        lobby_id VARCHAR(20) UNIQUE NOT NULL,
        host_id VARCHAR(100) NOT NULL,
        status VARCHAR(20) DEFAULT 'waiting',
        phase VARCHAR(20) DEFAULT 'lobby',
        scenario_id INTEGER,
        max_players INTEGER DEFAULT 10,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS room_players (
        id SERIAL PRIMARY KEY,
        room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
        user_id VARCHAR(100) NOT NULL,
        user_name VARCHAR(50) NOT NULL,
        is_host BOOLEAN DEFAULT FALSE,
        is_kicked BOOLEAN DEFAULT FALSE,
        is_connected BOOLEAN DEFAULT TRUE,
        characteristics JSONB,
        socket_id VARCHAR(100),
        joined_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(room_id, user_id)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS votes (
        id SERIAL PRIMARY KEY,
        room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
        vote_session_id VARCHAR(100) NOT NULL,
        voter_id VARCHAR(100) NOT NULL,
        voted_for_id VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log('✅ Database tables initialized');
  } catch (err) {
    console.error('❌ DB init error:', err.message);
  }
}

initDB();

// Auth endpoints
app.post('/api/auth/login', async (req, res) => {
  const { name, password, secretCode } = req.body;

  if (!name || !password || !secretCode) {
    return res.status(400).json({ success: false, message: 'Все поля обязательны' });
  }

  if (!pool) {
    // No DB - create a simple in-memory auth
    const userId = `user_${name.toLowerCase().replace(/\s/g, '_')}_${Date.now()}`;
    return res.json({ success: true, user: { id: userId, name, isNew: true } });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE name = $1', [name]);

    if (result.rows.length === 0) {
      // Register new user
      const insertResult = await pool.query(
        'INSERT INTO users (name, password_hash, secret_code) VALUES ($1, $2, $3) RETURNING id, name',
        [name.trim(), password, secretCode]
      );
      const newUser = insertResult.rows[0];
      return res.json({
        success: true,
        user: { id: `db_${newUser.id}`, name: newUser.name, isNew: true },
      });
    }

    const user = result.rows[0];
    if (user.password_hash !== password || user.secret_code !== secretCode) {
      return res.status(401).json({ success: false, message: 'Неверный пароль или секретный код' });
    }

    return res.json({
      success: true,
      user: { id: `db_${user.id}`, name: user.name, isNew: false },
    });
  } catch (err) {
    console.error('Auth error:', err);
    res.status(500).json({ success: false, message: 'Ошибка сервера: ' + err.message });
  }
});

// In-memory game state
const gameRooms = new Map();

function getRoom(lobbyId) {
  return gameRooms.get(lobbyId);
}

function broadcastRoom(lobbyId) {
  const room = getRoom(lobbyId);
  if (room) {
    io.to(lobbyId).emit('room:update', room);
  }
}

async function saveRoomToDB(lobbyId, hostId) {
  if (!pool) return null;
  try {
    const result = await pool.query(
      `INSERT INTO rooms (lobby_id, host_id, status, phase)
       VALUES ($1, $2, 'waiting', 'lobby')
       ON CONFLICT (lobby_id) DO UPDATE SET host_id = $2, updated_at = NOW()
       RETURNING id`,
      [lobbyId, hostId]
    );
    return result.rows[0]?.id;
  } catch (err) {
    console.error('saveRoomToDB error:', err.message);
    return null;
  }
}

async function savePlayerToDB(lobbyId, userId, userName, isHost, socketId) {
  if (!pool) return;
  try {
    const roomResult = await pool.query('SELECT id FROM rooms WHERE lobby_id = $1', [lobbyId]);
    if (roomResult.rows.length === 0) return;
    const roomId = roomResult.rows[0].id;
    await pool.query(
      `INSERT INTO room_players (room_id, user_id, user_name, is_host, socket_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (room_id, user_id) DO UPDATE SET socket_id = $5, is_connected = true`,
      [roomId, userId, userName, isHost, socketId]
    );
  } catch (err) {
    console.error('savePlayerToDB error:', err.message);
  }
}

// Active timers map
const activeTimers = new Map();

io.on('connection', (socket) => {
  console.log(`🔌 Connected: ${socket.id}`);

  socket.on('room:create', async ({ lobbyId, hostId, hostName }) => {
    try {
      await saveRoomToDB(lobbyId, hostId);

      const room = {
        id: lobbyId,
        lobbyId,
        hostId,
        players: [],
        status: 'waiting',
        phase: 'lobby',
        maxPlayers: 10,
        timer: 0,
        currentVote: null,
      };

      gameRooms.set(lobbyId, room);
      socket.join(lobbyId);

      const hostPlayer = {
        id: hostId,
        name: hostName,
        isHost: true,
        isKicked: false,
        isConnected: true,
        socketId: socket.id,
        characteristics: null,
      };
      room.players.push(hostPlayer);

      socket.data.lobbyId = lobbyId;
      socket.data.userId = hostId;

      await savePlayerToDB(lobbyId, hostId, hostName, true, socket.id);

      socket.emit('room:created', { room });
      broadcastRoom(lobbyId);
    } catch (err) {
      console.error('room:create error:', err);
      socket.emit('error', { message: 'Ошибка создания комнаты' });
    }
  });

  socket.on('room:join', async ({ lobbyId, userId, userName }) => {
    try {
      let room = getRoom(lobbyId);

      if (!room) {
        socket.emit('error', { message: 'Комната не найдена. Проверьте ID.' });
        return;
      }

      socket.join(lobbyId);

      const existingPlayer = room.players.find(p => p.id === userId);
      if (existingPlayer) {
        existingPlayer.isConnected = true;
        existingPlayer.socketId = socket.id;
      } else {
        if (room.players.length >= room.maxPlayers) {
          socket.emit('error', { message: 'Комната заполнена' });
          return;
        }
        const newPlayer = {
          id: userId,
          name: userName,
          isHost: false,
          isKicked: false,
          isConnected: true,
          socketId: socket.id,
          characteristics: null,
        };
        room.players.push(newPlayer);
        await savePlayerToDB(lobbyId, userId, userName, false, socket.id);
      }

      socket.data.lobbyId = lobbyId;
      socket.data.userId = userId;

      socket.emit('room:joined', { room });
      broadcastRoom(lobbyId);
    } catch (err) {
      console.error('room:join error:', err);
      socket.emit('error', { message: 'Ошибка входа в комнату' });
    }
  });

  socket.on('game:start', async ({ lobbyId, scenarioId, characteristics, scenario, prisonData }) => {
    try {
      const room = getRoom(lobbyId);
      if (!room) return;

      room.status = 'playing';
      room.phase = 'game';
      room.scenarioId = scenarioId;
      room.scenario = scenario;
      room.prisonData = prisonData;

      if (characteristics) {
        Object.entries(characteristics).forEach(([playerId, chars]) => {
          const player = room.players.find(p => p.id === playerId);
          if (player) {
            player.characteristics = chars;
          }
        });
      }

      if (pool) {
        await pool.query(
          'UPDATE rooms SET status = $1, phase = $2, scenario_id = $3, updated_at = NOW() WHERE lobby_id = $4',
          ['playing', 'game', scenarioId, lobbyId]
        ).catch(e => console.error('game:start DB error:', e.message));
      }

      broadcastRoom(lobbyId);
    } catch (err) {
      console.error('game:start error:', err);
    }
  });

  socket.on('player:reveal', ({ lobbyId, playerId, field }) => {
    const room = getRoom(lobbyId);
    if (!room) return;
    const player = room.players.find(p => p.id === playerId);
    if (player && player.characteristics) {
      const chars = player.characteristics;
      if (!chars.revealedFields) chars.revealedFields = [];
      const idx = chars.revealedFields.indexOf(field);
      if (idx === -1) {
        chars.revealedFields.push(field);
      } else {
        chars.revealedFields.splice(idx, 1); // toggle off
      }
    }
    broadcastRoom(lobbyId);
  });

  socket.on('vote:start', ({ lobbyId }) => {
    const room = getRoom(lobbyId);
    if (!room) return;
    room.phase = 'voting';
    room.currentVote = {
      id: Date.now().toString(),
      votes: {},
      isActive: true,
      startTime: Date.now(),
    };
    broadcastRoom(lobbyId);
  });

  socket.on('vote:cast', async ({ lobbyId, voterId, votedForId }) => {
    const room = getRoom(lobbyId);
    if (!room || !room.currentVote || !room.currentVote.isActive) return;

    room.currentVote.votes[voterId] = votedForId;

    if (pool) {
      try {
        const dbRoom = await pool.query('SELECT id FROM rooms WHERE lobby_id = $1', [lobbyId]);
        if (dbRoom.rows.length > 0) {
          await pool.query(
            'INSERT INTO votes (room_id, vote_session_id, voter_id, voted_for_id) VALUES ($1, $2, $3, $4)',
            [dbRoom.rows[0].id, room.currentVote.id, voterId, votedForId]
          );
        }
      } catch (err) {
        console.error('vote:cast DB error:', err.message);
      }
    }

    const activePlayers = room.players.filter(p => !p.isKicked && !p.isHost);
    const voteCount = Object.keys(room.currentVote.votes).length;
    if (voteCount >= activePlayers.length) {
      room.currentVote.isActive = false;
      room.phase = 'results';
    }

    broadcastRoom(lobbyId);
  });

  socket.on('vote:stop', ({ lobbyId }) => {
    const room = getRoom(lobbyId);
    if (!room || !room.currentVote) return;
    room.currentVote.isActive = false;
    room.phase = 'results';
    broadcastRoom(lobbyId);
  });

  socket.on('vote:reset', ({ lobbyId }) => {
    const room = getRoom(lobbyId);
    if (!room) return;
    room.currentVote = null;
    room.phase = 'game';
    broadcastRoom(lobbyId);
  });

  socket.on('player:kick', async ({ lobbyId, playerId }) => {
    const room = getRoom(lobbyId);
    if (!room) return;
    const player = room.players.find(p => p.id === playerId);
    if (player) {
      player.isKicked = true;
      if (pool) {
        pool.query(
          'UPDATE room_players SET is_kicked = true WHERE user_id = $1 AND room_id = (SELECT id FROM rooms WHERE lobby_id = $2)',
          [playerId, lobbyId]
        ).catch(e => console.error('kick DB error:', e.message));
      }
    }
    broadcastRoom(lobbyId);
  });

  socket.on('timer:start', ({ lobbyId, seconds }) => {
    const room = getRoom(lobbyId);
    if (!room) return;

    // Clear existing timer for this room
    if (activeTimers.has(lobbyId)) {
      clearInterval(activeTimers.get(lobbyId));
      activeTimers.delete(lobbyId);
    }

    room.timer = seconds;
    room.timerEnd = Date.now() + seconds * 1000;

    io.to(lobbyId).emit('timer:tick', { seconds });

    const interval = setInterval(() => {
      const r = getRoom(lobbyId);
      if (!r) {
        clearInterval(interval);
        activeTimers.delete(lobbyId);
        return;
      }
      const remaining = Math.max(0, Math.ceil((r.timerEnd - Date.now()) / 1000));
      r.timer = remaining;
      io.to(lobbyId).emit('timer:tick', { seconds: remaining });
      if (remaining <= 0) {
        clearInterval(interval);
        activeTimers.delete(lobbyId);
      }
    }, 1000);

    activeTimers.set(lobbyId, interval);
  });

  socket.on('timer:stop', ({ lobbyId }) => {
    const room = getRoom(lobbyId);
    if (!room) return;
    if (activeTimers.has(lobbyId)) {
      clearInterval(activeTimers.get(lobbyId));
      activeTimers.delete(lobbyId);
    }
    room.timer = 0;
    io.to(lobbyId).emit('timer:tick', { seconds: 0 });
  });

  socket.on('disconnect', () => {
    const { lobbyId, userId } = socket.data || {};
    if (lobbyId && userId) {
      const room = getRoom(lobbyId);
      if (room) {
        const player = room.players.find(p => p.id === userId);
        if (player) {
          player.isConnected = false;
        }
        broadcastRoom(lobbyId);
      }
    }
    console.log(`🔌 Disconnected: ${socket.id}`);
  });
});

// Fallback to React app for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Prison Online Server running on port ${PORT}`);
  console.log(`📁 Serving static files from: ${distPath}`);
});
