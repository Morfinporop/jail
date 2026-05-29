import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Socket } from 'socket.io-client';
import type { GameRoom } from '../types/game';
import { generateCharacteristics, generatePrisonData, SCENARIOS, generateLobbyId } from '../utils/gameData';

interface LobbyScreenProps {
  user: { id: string; name: string };
  socket: Socket;
  initialLobbyId?: string;
  onGameStart: (room: GameRoom) => void;
}

export default function LobbyScreen({ user, socket, initialLobbyId, onGameStart }: LobbyScreenProps) {
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [lobbyId, setLobbyId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (initialLobbyId) {
      // Join existing room
      joinRoom(initialLobbyId);
    } else {
      // Create new room
      createRoom();
    }

    socket.on('room:update', (updatedRoom: GameRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom.phase === 'game' || updatedRoom.status === 'playing') {
        onGameStart(updatedRoom);
      }
    });

    socket.on('room:created', ({ room: r }: { room: GameRoom }) => {
      setRoom(r);
      setLobbyId(r.lobbyId);
      setCreating(false);
    });

    socket.on('room:joined', ({ room: r }: { room: GameRoom }) => {
      setRoom(r);
      setLobbyId(r.lobbyId);
    });

    socket.on('error', ({ message }: { message: string }) => {
      alert(message);
    });

    return () => {
      socket.off('room:update');
      socket.off('room:created');
      socket.off('room:joined');
      socket.off('error');
    };
  }, []);

  const createRoom = () => {
    setCreating(true);
    const newLobbyId = generateLobbyId();
    setLobbyId(newLobbyId);
    socket.emit('room:create', {
      lobbyId: newLobbyId,
      hostId: user.id,
      hostName: user.name,
    });
  };

  const joinRoom = (id: string) => {
    socket.emit('room:join', {
      lobbyId: id,
      userId: user.id,
      userName: user.name,
    });
  };

  const startGame = () => {
    if (!room || room.players.length < 4) {
      alert('Минимум 4 игрока для старта!');
      return;
    }

    // Generate characteristics for all players
    const characteristics: Record<string, any> = {};
    room.players.forEach(p => {
      characteristics[p.id] = generateCharacteristics();
    });

    const randomScenario = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];

    socket.emit('game:start', {
      lobbyId: room.lobbyId,
      scenarioId: randomScenario.id,
      characteristics,
      scenario: randomScenario,
      prisonData: generatePrisonData(room.players.length),
    });
  };

  const copyLink = () => {
    const link = `${window.location.origin}/lobby${lobbyId}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const isHost = room?.players.find(p => p.id === user.id)?.isHost;
  const playerCount = room?.players?.length || 0;
  const maxPlayers = 10;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      {/* Background */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-black via-gray-950 to-black" />
        <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <motion.path
            d="M-100,450 C200,300 400,600 700,450 C1000,300 1200,600 1540,450"
            stroke="rgba(234,179,8,0.2)" strokeWidth="1" fill="none"
            animate={{ strokeDashoffset: [0, 1000] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            strokeDasharray="10 20"
          />
        </svg>
      </div>

      {creating ? (
        <div className="relative z-10 text-center">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(234,179,8,0.8)" strokeWidth="2">
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          </motion.div>
          <p className="text-gray-400 mt-4" style={{ fontFamily: '"Courier New", Courier, monospace' }}>Создание комнаты...</p>
        </div>
      ) : (
        <div className="relative z-10 w-full max-w-2xl">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-6">
            <h1
              className="text-3xl font-black uppercase text-white mb-1"
              style={{ fontFamily: '"Courier New", Courier, monospace', letterSpacing: '0.1em' }}
            >
              ЛОББИ
            </h1>
            <div className="flex items-center justify-center gap-2">
              <code
                className="text-yellow-400 text-sm px-3 py-1 rounded-lg border border-yellow-500/30"
                style={{
                  background: 'rgba(234,179,8,0.08)',
                  fontFamily: '"Courier New", Courier, monospace',
                }}
              >
                /lobby{lobbyId}
              </code>
              <button onClick={copyLink} className="text-gray-500 hover:text-yellow-400 transition-colors">
                {copied ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                )}
              </button>
            </div>
          </motion.div>

          {/* Players count */}
          <div
            className="rounded-2xl p-4 mb-4 border border-white/8"
            style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(10px)' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-gray-400 text-sm" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                ИГРОКИ
              </span>
              <span className="text-yellow-400 font-bold" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                {playerCount}/{maxPlayers}
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #EAB308, #F59E0B)' }}
                animate={{ width: `${(playerCount / maxPlayers) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>

            {playerCount < 4 && (
              <p className="text-red-400/70 text-xs mt-2" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                Минимум 4 игрока для старта
              </p>
            )}
          </div>

          {/* Players list */}
          <div
            className="rounded-2xl p-4 mb-4 border border-white/8 space-y-2"
            style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(10px)' }}
          >
            <AnimatePresence>
              {room?.players.map((player, index) => (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-3 p-2 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.03)' }}
                >
                  {/* Avatar */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0"
                    style={{ background: 'rgba(255,255,255,0.08)' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  </div>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-white text-sm font-medium truncate"
                        style={{ fontFamily: '"Courier New", Courier, monospace' }}
                      >
                        {player.name}
                      </span>
                      {player.isHost && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full text-yellow-400 border border-yellow-500/30 shrink-0"
                          style={{ background: 'rgba(234,179,8,0.08)', fontFamily: '"Courier New", Courier, monospace' }}
                        >
                          Ведущий
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${player.isConnected ? 'bg-green-500' : 'bg-gray-600'}`} />
                      <span className="text-gray-600 text-xs">
                        {player.isConnected ? 'онлайн' : 'оффлайн'}
                      </span>
                    </div>
                  </div>

                  {/* Player number */}
                  <span className="text-gray-600 text-sm font-mono">#{index + 1}</span>
                </motion.div>
              ))}
            </AnimatePresence>

            {(!room?.players || room.players.length === 0) && (
              <div className="text-center text-gray-700 py-4" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                Ожидание игроков...
              </div>
            )}
          </div>

          {/* Start button (host only) */}
          {isHost && (
            <motion.button
              onClick={startGame}
              disabled={playerCount < 4}
              whileHover={playerCount >= 4 ? { scale: 1.02, boxShadow: '0 0 40px rgba(234,179,8,0.5)' } : {}}
              whileTap={playerCount >= 4 ? { scale: 0.98 } : {}}
              className="w-full py-4 rounded-2xl font-black text-black text-xl uppercase tracking-widest transition-all"
              style={{
                background: playerCount >= 4
                  ? 'linear-gradient(135deg, #EAB308, #F59E0B)'
                  : 'rgba(255,255,255,0.1)',
                color: playerCount >= 4 ? '#000' : 'rgba(255,255,255,0.2)',
                fontFamily: '"Courier New", Courier, monospace',
                cursor: playerCount >= 4 ? 'pointer' : 'not-allowed',
              }}
            >
              СТАРТ
            </motion.button>
          )}

          {!isHost && (
            <div
              className="text-center text-gray-600 text-sm py-3"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              Ожидание старта от ведущего...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
