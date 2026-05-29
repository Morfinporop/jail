import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Socket } from 'socket.io-client';
import type { GameRoom, Player } from '../types/game';

interface VotingPanelProps {
  room: GameRoom;
  currentUserId: string;
  socket: Socket;
  isHost?: boolean;
}

interface VoteResult {
  player: Player;
  votes: string[];
  percentage: number;
}

export default function VotingPanel({ room, currentUserId, socket }: VotingPanelProps) {
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);

  const isVoting = room.phase === 'voting';
  const isResults = room.phase === 'results';

  const currentVote = (room as any).currentVote;
  const votes: Record<string, string> = currentVote?.votes || {};

  const myPlayer = room.players.find(p => p.id === currentUserId);
  const isKicked = myPlayer?.isKicked || false;

  const activePlayers = room.players.filter(p => !p.isKicked);

  const handleVote = () => {
    if (!selectedPlayer || hasVoted || isKicked) return;
    socket.emit('vote:cast', {
      lobbyId: room.lobbyId,
      voterId: currentUserId,
      votedForId: selectedPlayer,
    });
    setHasVoted(true);
  };

  const myVote = votes[currentUserId];
  const alreadyVoted = !!myVote || hasVoted;

  // Calculate results
  const voteResults: VoteResult[] = activePlayers.map(player => {
    const playerVotes = Object.entries(votes)
      .filter(([, votedFor]) => votedFor === player.id)
      .map(([voterId]) => {
        const voter = room.players.find(p => p.id === voterId);
        return voter?.name || voterId;
      });
    return {
      player,
      votes: playerVotes,
      percentage: activePlayers.length > 0 ? (playerVotes.length / activePlayers.length) * 100 : 0,
    };
  }).sort((a, b) => b.votes.length - a.votes.length);

  const nonVoters = activePlayers.filter(p => !votes[p.id] && p.id !== currentUserId);
  const voterCount = Object.keys(votes).length;

  const playerIndex = (playerId: string) => room.players.findIndex(p => p.id === playerId) + 1;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        className="fixed bottom-0 left-0 right-0 z-30 max-h-[60vh] overflow-y-auto"
        style={{
          background: 'rgba(15,15,15,0.97)',
          backdropFilter: 'blur(30px)',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div className="max-w-4xl mx-auto p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {isVoting && (
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="w-2.5 h-2.5 rounded-full bg-yellow-400"
                />
              )}
              <h3
                className="text-white font-bold text-sm uppercase tracking-wider"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                {isVoting ? 'Голосование' : 'Результаты голосования'}
              </h3>
              <span
                className="text-gray-500 text-xs"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                {voterCount}/{activePlayers.length}
              </span>
            </div>
          </div>

          {/* Voting phase - player selection */}
          {isVoting && !isKicked && (
            <div className="mb-4">
              <p
                className="text-gray-500 text-xs mb-3"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                Выберите игрока для голосования:
              </p>
              <div className="space-y-2">
                {activePlayers
                  .filter(p => p.id !== currentUserId)
                  .map(player => (
                    <motion.button
                      key={player.id}
                      onClick={() => !alreadyVoted && setSelectedPlayer(player.id)}
                      whileHover={!alreadyVoted ? { x: 4 } : {}}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left"
                      style={{
                        border: selectedPlayer === player.id
                          ? '1px solid rgba(234,179,8,0.5)'
                          : myVote === player.id
                          ? '1px solid rgba(239,68,68,0.4)'
                          : '1px solid rgba(255,255,255,0.06)',
                        background: selectedPlayer === player.id
                          ? 'rgba(234,179,8,0.1)'
                          : myVote === player.id
                          ? 'rgba(239,68,68,0.08)'
                          : 'rgba(255,255,255,0.02)',
                        cursor: alreadyVoted ? 'not-allowed' : 'pointer',
                        opacity: alreadyVoted && myVote !== player.id ? 0.5 : 1,
                      }}
                    >
                      {/* Avatar */}
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: 'rgba(255,255,255,0.06)' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                          <circle cx="12" cy="7" r="4"/>
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-white text-sm font-medium"
                            style={{ fontFamily: '"Courier New", Courier, monospace' }}
                          >
                            #{playerIndex(player.id)} {player.name}
                          </span>
                          {votes[player.id] && (
                            <span className="text-xs text-gray-600" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                              ({Object.values(votes).filter(v => v === player.id).length} голос.)
                            </span>
                          )}
                        </div>
                      </div>
                      {selectedPlayer === player.id && !alreadyVoted && (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="2.5">
                          <polyline points="9 11 12 14 22 4"/>
                          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                        </svg>
                      )}
                      {myVote === player.id && (
                        <span className="text-red-400 text-xs" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                          ваш голос
                        </span>
                      )}
                    </motion.button>
                  ))}
              </div>

              {!alreadyVoted && selectedPlayer && (
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={handleVote}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full mt-4 py-3 rounded-xl font-bold text-black uppercase tracking-wider"
                  style={{
                    background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
                    fontFamily: '"Courier New", Courier, monospace',
                  }}
                >
                  ГОЛОСОВАТЬ
                </motion.button>
              )}

              {alreadyVoted && (
                <div
                  className="mt-4 py-3 text-center rounded-xl border border-green-500/20"
                  style={{ background: 'rgba(34,197,94,0.05)', fontFamily: '"Courier New", Courier, monospace' }}
                >
                  <span className="text-green-400 text-sm">Голос отдан</span>
                </div>
              )}
            </div>
          )}

          {isKicked && isVoting && (
            <div
              className="mb-4 py-3 text-center rounded-xl border border-red-500/20"
              style={{ background: 'rgba(239,68,68,0.05)', fontFamily: '"Courier New", Courier, monospace' }}
            >
              <span className="text-red-400 text-sm">Вы выгнаны и не можете голосовать</span>
            </div>
          )}

          {/* Results phase */}
          {isResults && (
            <div className="space-y-3">
              {voteResults.map((result, i) => (
                <motion.div
                  key={result.player.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-xl p-3 border border-white/6"
                  style={{ background: 'rgba(255,255,255,0.03)' }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(255,255,255,0.06)' }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span
                          className="text-white text-sm font-medium"
                          style={{ fontFamily: '"Courier New", Courier, monospace' }}
                        >
                          #{playerIndex(result.player.id)} {result.player.name}
                        </span>
                        <span
                          className="text-yellow-400 text-sm font-bold"
                          style={{ fontFamily: '"Courier New", Courier, monospace' }}
                        >
                          {Math.round(result.percentage)}%
                        </span>
                      </div>
                      {/* Progress bar */}
                      <div className="mt-1.5 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${result.percentage}%` }}
                          transition={{ duration: 0.8, delay: i * 0.1 }}
                          className="h-full rounded-full"
                          style={{
                            background: result.percentage > 50
                              ? 'linear-gradient(90deg, #EF4444, #DC2626)'
                              : 'linear-gradient(90deg, #EAB308, #F59E0B)',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  {result.votes.length > 0 && (
                    <div className="pl-11 text-xs text-gray-600 flex flex-wrap gap-1" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                      {result.votes.map((name, j) => (
                        <span key={j} className="px-1.5 py-0.5 rounded bg-white/5 text-gray-500">
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}

              {/* Non voters */}
              {nonVoters.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/8">
                  <p
                    className="text-gray-600 text-xs mb-2"
                    style={{ fontFamily: '"Courier New", Courier, monospace' }}
                  >
                    Не проголосовали:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {nonVoters.map(p => (
                      <span
                        key={p.id}
                        className="px-2 py-1 rounded-lg text-xs border border-white/6 text-gray-500"
                        style={{ background: 'rgba(255,255,255,0.02)', fontFamily: '"Courier New", Courier, monospace' }}
                      >
                        #{playerIndex(p.id)} {p.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
