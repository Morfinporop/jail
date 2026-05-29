import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AuthScreen from './components/AuthScreen';
import HomeScreen from './components/HomeScreen';
import LobbyScreen from './components/LobbyScreen';
import GameScreen from './components/GameScreen';
import { getSocket } from './utils/socket';
import type { GameRoom } from './types/game';
import type { Socket } from 'socket.io-client';

type Screen = 'auth' | 'home' | 'lobby' | 'game';

interface User {
  id: string;
  name: string;
}

function useUser() {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('prison_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback((u: User) => {
    const userWithId = { ...u, id: u.id?.toString() || `user_${Date.now()}` };
    localStorage.setItem('prison_user', JSON.stringify(userWithId));
    setUser(userWithId);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('prison_user');
    setUser(null);
  }, []);

  return { user, login, logout };
}

export default function App() {
  const { user, login, logout } = useUser();
  const [screen, setScreen] = useState<Screen>(() => {
    // Check URL for lobby
    const path = window.location.pathname;
    if (path.startsWith('/lobby') && path.length > '/lobby'.length) {
      return user ? 'lobby' : 'auth';
    }
    return user ? 'home' : 'auth';
  });
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null);
  const [joinLobbyId, setJoinLobbyId] = useState<string | undefined>(() => {
    const path = window.location.pathname;
    if (path.startsWith('/lobby')) {
      return path.replace('/lobby', '').replace('/', '') || undefined;
    }
    return undefined;
  });
  const [socket, setSocket] = useState<Socket | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);

  // Initialize socket
  useEffect(() => {
    const s = getSocket();
    setSocket(s);

    s.on('connect', () => {
      setSocketConnected(true);
    });
    s.on('disconnect', () => {
      setSocketConnected(false);
    });

    if (s.connected) setSocketConnected(true);

    return () => {
      s.off('connect');
      s.off('disconnect');
    };
  }, []);

  const handleLogin = (userData: { id: string; name: string }) => {
    login(userData);
    // Check if we need to go to lobby
    const path = window.location.pathname;
    if (path.startsWith('/lobby') && path.length > '/lobby'.length) {
      setScreen('lobby');
    } else {
      setScreen('home');
    }
  };

  const handleCreateGame = () => {
    setJoinLobbyId(undefined);
    setScreen('lobby');
  };

  const handleJoinGame = (lobbyId: string) => {
    setJoinLobbyId(lobbyId);
    setScreen('lobby');
  };

  const handleGameStart = (room: GameRoom) => {
    setCurrentRoom(room);
    setScreen('game');
  };

  // Handle URL changes for lobby links
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/lobby') && path.length > '/lobby'.length) {
        const id = path.replace('/lobby', '').replace('/', '');
        setJoinLobbyId(id);
        setScreen(user ? 'lobby' : 'auth');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  return (
    <div className="min-h-screen bg-black">
      {/* Connection indicator */}
      {screen !== 'auth' && (
        <div className="fixed top-4 right-4 z-[100] flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-500' : 'bg-red-500'}`}
            style={{ boxShadow: socketConnected ? '0 0 6px #22C55E' : '0 0 6px #EF4444' }}
          />
          <span
            className="text-xs text-gray-600 hidden md:block"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            {socketConnected ? 'онлайн' : 'переподключение...'}
          </span>
          {user && (
            <button
              onClick={() => { logout(); setScreen('auth'); }}
              className="text-xs text-gray-700 hover:text-gray-500 ml-2 transition-colors"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              выйти
            </button>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {screen === 'auth' && (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <AuthScreen onLogin={handleLogin} />
          </motion.div>
        )}

        {screen === 'home' && user && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <HomeScreen
              user={user}
              onCreateGame={handleCreateGame}
              onJoinGame={handleJoinGame}
            />
          </motion.div>
        )}

        {screen === 'lobby' && user && socket && (
          <motion.div
            key="lobby"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <LobbyScreen
              user={user}
              socket={socket}
              initialLobbyId={joinLobbyId}
              onGameStart={handleGameStart}
            />
          </motion.div>
        )}

        {screen === 'game' && user && socket && currentRoom && (
          <motion.div
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <GameScreen
              user={user}
              socket={socket}
              room={currentRoom}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
