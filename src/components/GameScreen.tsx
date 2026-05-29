import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Socket } from 'socket.io-client';
import type { GameRoom } from '../types/game';
import { SCENARIOS, generatePrisonData } from '../utils/gameData';
import PlayerTable from './PlayerTable';
import HostPanel from './HostPanel';
import VotingPanel from './VotingPanel';
import Timer from './Timer';

interface GameScreenProps {
  user: { id: string; name: string };
  socket: Socket;
  room: GameRoom;
}

export default function GameScreen({ user, socket, room: initialRoom }: GameScreenProps) {
  const [room, setRoom] = useState<GameRoom>(initialRoom);
  const [showHostPanel, setShowHostPanel] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);
  const scenarioRef = useRef<HTMLDivElement>(null);

  const myPlayer = room.players.find(p => p.id === user.id);
  const isHost = myPlayer?.isHost || false;
  const isKicked = myPlayer?.isKicked || false;

  const scenario = SCENARIOS.find(s => s.id === (room as any).scenarioId) || SCENARIOS[0];
  const prisonData = (room as any).prisonData || generatePrisonData(room.players.length);

  useEffect(() => {
    socket.on('room:update', (updatedRoom: GameRoom) => {
      setRoom(updatedRoom);
    });

    socket.on('timer:tick', ({ seconds }: { seconds: number }) => {
      setTimerSeconds(seconds);
    });

    return () => {
      socket.off('room:update');
      socket.off('timer:tick');
    };
  }, []);

  const scrollToTable = () => {
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activePlayers = room.players.filter(p => !p.isKicked);

  return (
    <div className="min-h-screen bg-black text-white relative">
      {/* Timer overlay */}
      {timerSeconds > 0 && <Timer seconds={timerSeconds} />}

      {/* Scenario Section */}
      <section ref={scenarioRef} className="relative min-h-screen">
        {/* Scenario image */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${scenario.image})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        {/* Dark overlay with wavy edges */}
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse 65% 55% at 50% 50%, transparent 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0.97) 100%)',
          }}
        />

        {/* Wavy overlay top and bottom */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <svg className="absolute top-0 left-0 w-full" height="120" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <motion.path
              d="M0,0 L1440,0 L1440,60 C1100,90 800,40 500,70 C300,90 150,50 0,70 Z"
              fill="black"
              animate={{ d: [
                "M0,0 L1440,0 L1440,60 C1100,90 800,40 500,70 C300,90 150,50 0,70 Z",
                "M0,0 L1440,0 L1440,55 C1100,80 800,45 500,65 C300,85 150,55 0,65 Z",
                "M0,0 L1440,0 L1440,60 C1100,90 800,40 500,70 C300,90 150,50 0,70 Z",
              ]}}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
          <svg className="absolute bottom-0 left-0 w-full" height="120" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <motion.path
              d="M0,120 L1440,120 L1440,60 C1100,30 800,80 500,50 C300,30 150,70 0,50 Z"
              fill="black"
              animate={{ d: [
                "M0,120 L1440,120 L1440,60 C1100,30 800,80 500,50 C300,30 150,70 0,50 Z",
                "M0,120 L1440,120 L1440,65 C1100,35 800,75 500,55 C300,35 150,65 0,55 Z",
                "M0,120 L1440,120 L1440,60 C1100,30 800,80 500,50 C300,30 150,70 0,50 Z",
              ]}}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>

        {/* Scenario content */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 py-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl w-full text-center"
          >
            <span
              className="text-yellow-400/80 text-xs uppercase tracking-widest mb-2 block"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              {scenario.category} • {scenario.year}
            </span>
            <h1
              className="text-white font-black text-4xl md:text-5xl uppercase mb-6"
              style={{
                fontFamily: '"Courier New", Courier, monospace',
                textShadow: '0 0 40px rgba(255,255,255,0.15)',
                letterSpacing: '0.06em',
              }}
            >
              {scenario.title}
            </h1>
            <div
              className="text-left rounded-2xl p-6 border border-white/10 mb-8"
              style={{
                background: 'rgba(0,0,0,0.75)',
                backdropFilter: 'blur(20px)',
              }}
            >
              {scenario.description.split('\n').map((line, i) => (
                <p key={i} className="text-gray-300 text-sm leading-7 mb-0.5">
                  {line.trim() && <span className="text-yellow-500/60 mr-2">›</span>}
                  {line}
                </p>
              ))}
            </div>
            <button
              onClick={scrollToTable}
              className="px-8 py-3 rounded-xl text-black font-bold uppercase tracking-widest text-sm"
              style={{
                background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
                fontFamily: '"Courier New", Courier, monospace',
                boxShadow: '0 4px 20px rgba(234,179,8,0.3)',
              }}
            >
              К таблице игроков ↓
            </button>
          </motion.div>
        </div>
      </section>

      {/* Prison Info Section */}
      <section className="bg-black py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h2
            className="text-center text-gray-300 text-xl font-bold uppercase tracking-wider mb-6"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            Условия содержания
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Мест', value: `${prisonData.totalSpots} чел.`, icon: (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
              )},
              { label: 'Еда', value: 'Консервы, зерно', icon: (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="1.5"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>
              )},
              { label: 'Вода', value: 'Подземный источник', icon: (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="1.5"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>
              )},
              { label: 'Койки', value: `${prisonData.totalSpots} шт.`, icon: (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="1.5"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
              )},
              { label: 'Сокамерники', value: `${prisonData.totalSpots} чел.`, icon: (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              )},
              { label: 'Охрана', value: 'Строгий режим', icon: (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="1.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              )},
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-xl p-4 border border-white/8 text-center"
                style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(10px)' }}
              >
                <div className="flex justify-center mb-2">{item.icon}</div>
                <div
                  className="text-yellow-400 text-xs uppercase tracking-wide mb-1 font-bold"
                  style={{ fontFamily: '"Courier New", Courier, monospace' }}
                >
                  {item.label}
                </div>
                <div className="text-gray-400 text-xs leading-tight">{item.value}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Players Table Section */}
      <section ref={tableRef} className="bg-black py-12 px-2">
        <div className="max-w-full overflow-x-auto">
          <div className="text-center mb-6">
            <h2
              className="text-white text-2xl font-black uppercase tracking-wider"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              Желающие попасть в тюрьму:{' '}
              <span className="text-yellow-400">{activePlayers.length}/{room.players.length}</span>
            </h2>
          </div>
          <PlayerTable
            players={room.players}
            currentUserId={user.id}
            isHost={isHost}
            isKicked={isKicked}
            socket={socket}
            lobbyId={room.lobbyId}
          />
        </div>
      </section>

      {/* Voting Panel */}
      {(room.phase === 'voting' || room.phase === 'results') && (
        <VotingPanel
          room={room}
          currentUserId={user.id}
          socket={socket}
          isHost={isHost}
        />
      )}

      {/* Host Panel Button */}
      {isHost && (
        <>
          <motion.button
            onClick={() => setShowHostPanel(!showHostPanel)}
            className="fixed bottom-6 left-6 z-40 px-5 py-3 rounded-xl font-bold text-black text-sm uppercase tracking-wider"
            style={{
              background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
              fontFamily: '"Courier New", Courier, monospace',
              boxShadow: '0 4px 20px rgba(234,179,8,0.4)',
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
          >
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
              Панель ведущего
            </span>
          </motion.button>

          <AnimatePresence>
            {showHostPanel && (
              <HostPanel
                room={room}
                socket={socket}
                onClose={() => setShowHostPanel(false)}
              />
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
