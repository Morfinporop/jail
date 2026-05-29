import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Socket } from 'socket.io-client';
import type { GameRoom } from '../types/game';

interface HostPanelProps {
  room: GameRoom;
  socket: Socket;
  onClose: () => void;
}

export default function HostPanel({ room, socket, onClose }: HostPanelProps) {
  const [timerInput, setTimerInput] = useState('15');

  const startTimer = () => {
    socket.emit('timer:start', { lobbyId: room.lobbyId, seconds: parseInt(timerInput) * 60 || 900 });
  };

  const startTimerSeconds = (secs: number) => {
    socket.emit('timer:start', { lobbyId: room.lobbyId, seconds: secs });
  };

  const stopTimer = () => {
    socket.emit('timer:stop', { lobbyId: room.lobbyId });
  };

  const startVoting = () => {
    socket.emit('vote:start', { lobbyId: room.lobbyId });
  };

  const stopVoting = () => {
    socket.emit('vote:stop', { lobbyId: room.lobbyId });
  };

  const resetVoting = () => {
    socket.emit('vote:reset', { lobbyId: room.lobbyId });
  };

  const isVoting = room.phase === 'voting';
  const isResults = room.phase === 'results';

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed right-0 top-0 bottom-0 z-50 w-72 flex flex-col"
      style={{
        background: 'rgba(15,15,15,0.97)',
        backdropFilter: 'blur(30px)',
        borderLeft: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b border-white/8"
        style={{ background: 'rgba(234,179,8,0.08)' }}
      >
        <div className="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="2">
            <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
          </svg>
          <span
            className="text-yellow-400 font-bold text-sm uppercase tracking-wider"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            Панель ведущего
          </span>
        </div>
        <button onClick={onClose} className="text-gray-600 hover:text-gray-400 transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Timer section */}
        <div
          className="rounded-xl p-4 border border-white/8"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        >
          <h3
            className="text-gray-400 text-xs uppercase tracking-wider mb-3 flex items-center gap-2"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            Таймер
          </h3>

          {/* Quick timer presets */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[30, 60, 90, 120, 180, 300].map(sec => (
              <button
                key={sec}
                onClick={() => startTimerSeconds(sec)}
                className="py-1.5 rounded-lg text-xs font-medium text-gray-400 border border-white/8 hover:border-yellow-500/30 hover:text-yellow-400 transition-all"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  fontFamily: '"Courier New", Courier, monospace',
                }}
              >
                {sec < 60 ? `${sec}с` : `${sec / 60}м`}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                type="number"
                value={timerInput}
                onChange={e => setTimerInput(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-yellow-500/40"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
                placeholder="мин"
                min="1"
                max="60"
              />
            </div>
            <button
              onClick={startTimer}
              className="px-3 py-2 rounded-lg text-black text-xs font-bold uppercase"
              style={{
                background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
                fontFamily: '"Courier New", Courier, monospace',
              }}
            >
              Старт
            </button>
          </div>

          <button
            onClick={stopTimer}
            className="w-full mt-2 py-2 rounded-lg text-gray-500 text-xs border border-white/8 hover:border-white/15 transition-all"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            Остановить
          </button>
        </div>

        {/* Voting section */}
        <div
          className="rounded-xl p-4 border border-white/8"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        >
          <h3
            className="text-gray-400 text-xs uppercase tracking-wider mb-3 flex items-center gap-2"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
            </svg>
            Голосование
          </h3>

          {!isVoting && !isResults && (
            <motion.button
              onClick={startVoting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-xl text-black font-bold text-sm uppercase tracking-wider"
              style={{
                background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
                fontFamily: '"Courier New", Courier, monospace',
              }}
            >
              <span className="flex items-center justify-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="9 11 12 14 22 4"/>
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                </svg>
                Запустить голосование
              </span>
            </motion.button>
          )}

          {isVoting && (
            <div className="space-y-2">
              <div
                className="flex items-center gap-2 py-2 px-3 rounded-lg"
                style={{ background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.2)' }}
              >
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="w-2 h-2 rounded-full bg-yellow-400"
                />
                <span className="text-yellow-400 text-xs font-medium" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                  Голосование активно
                </span>
              </div>
              <button
                onClick={stopVoting}
                className="w-full py-2.5 rounded-lg text-white text-xs font-bold uppercase border border-red-500/30 hover:bg-red-500/10 transition-all"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                Остановить голосование
              </button>
            </div>
          )}

          {isResults && (
            <div className="space-y-2">
              <div
                className="py-2 px-3 rounded-lg text-center"
                style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}
              >
                <span className="text-green-400 text-xs font-medium" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                  Результаты готовы
                </span>
              </div>
              <button
                onClick={resetVoting}
                className="w-full py-2.5 rounded-lg text-gray-400 text-xs border border-white/8 hover:border-white/15 transition-all"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                Сбросить / Новое голосование
              </button>
            </div>
          )}
        </div>

        {/* Players info */}
        <div
          className="rounded-xl p-4 border border-white/8"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        >
          <h3
            className="text-gray-400 text-xs uppercase tracking-wider mb-3"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            Игроки ({room.players.length})
          </h3>
          <div className="space-y-2">
            {room.players.map((player, i) => (
              <div key={player.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-gray-600 text-xs w-4">{i + 1}</span>
                  <span
                    className="text-xs truncate max-w-[140px]"
                    style={{
                      fontFamily: '"Courier New", Courier, monospace',
                      color: player.isKicked ? '#6B7280' : player.isHost ? '#EAB308' : '#D1D5DB',
                      textDecoration: player.isKicked ? 'line-through' : 'none',
                    }}
                  >
                    {player.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${player.isConnected ? 'bg-green-500' : 'bg-gray-600'}`} />
                  {player.isKicked && (
                    <span className="text-red-500/60 text-xs" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                      выгнан
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
