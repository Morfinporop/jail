import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Socket } from 'socket.io-client';
import type { Player } from '../types/game';

interface PlayerTableProps {
  players: Player[];
  currentUserId: string;
  isHost: boolean;
  isKicked?: boolean;
  socket: Socket;
  lobbyId: string;
}

const TABLE_COLUMNS = [
  { key: 'num', label: '№ Имя', width: 'w-32' },
  { key: 'gender', label: 'Пол', width: 'w-36' },
  { key: 'build', label: 'Телосложение', width: 'w-40' },
  { key: 'humanTrait', label: 'Человеческая черта', width: 'w-36' },
  { key: 'profession', label: 'Профессия', width: 'w-40' },
  { key: 'health', label: 'Здоровье', width: 'w-36' },
  { key: 'hobby', label: 'Хобби/ Увлечение', width: 'w-36' },
  { key: 'phobia', label: 'Фобия/Страх', width: 'w-44' },
  { key: 'largeInventory', label: 'Крупный инвентарь', width: 'w-36' },
  { key: 'backpack', label: 'Рюкзак', width: 'w-36' },
  { key: 'additionalInfo', label: 'Дополнительное сведение', width: 'w-44' },
];

const CHAR_FIELDS = [
  'gender', 'build', 'humanTrait', 'profession',
  'health', 'hobby', 'phobia', 'largeInventory',
  'backpack', 'additionalInfo',
];

interface LockButtonProps {
  playerId: string;
  field: string;
  currentUserId: string;
  isHost: boolean;
  revealedFields: string[];
  onToggle: (field: string) => void;
}

function LockButton({ field, revealedFields, onToggle, currentUserId, playerId }: LockButtonProps) {
  const isRevealed = revealedFields.includes(field);
  const canToggle = playerId === currentUserId;

  if (!canToggle) {
    return (
      <div className="ml-1 opacity-30">
        {isRevealed ? (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={() => onToggle(field)}
      className="ml-1 opacity-60 hover:opacity-100 transition-opacity"
    >
      <motion.div whileTap={{ scale: 0.8 }}>
        {isRevealed ? (
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
          </svg>
        ) : (
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        )}
      </motion.div>
    </button>
  );
}

export default function PlayerTable({ players, currentUserId, isHost, socket, lobbyId }: PlayerTableProps) {
  const [_expandedPlayer, _setExpandedPlayer] = useState<string | null>(null);

  const toggleReveal = (playerId: string, field: string) => {
    socket.emit('player:reveal', { lobbyId, playerId, field });
  };

  const handleKick = (playerId: string) => {
    if (window.confirm('Выгнать этого игрока?')) {
      socket.emit('player:kick', { lobbyId, playerId });
    }
  };

  const getFieldValue = (player: Player, field: string): string => {
    if (!player.characteristics) return '';
    const chars = player.characteristics as any;
    return chars[field] || '';
  };

  const isFieldRevealed = (player: Player, field: string): boolean => {
    if (!player.characteristics) return false;
    const chars = player.characteristics as any;
    const revealedFields = chars.revealedFields || [];
    // Always reveal own fields
    if (player.id === currentUserId || isHost) return true;
    return revealedFields.includes(field);
  };

  return (
    <div className="px-2 pb-8">
      <div
        className="rounded-2xl border border-white/10 overflow-hidden"
        style={{ background: 'rgba(20,20,20,0.9)', backdropFilter: 'blur(20px)' }}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.05)' }}>
                        {TABLE_COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`${col.width} px-3 py-4 text-left border-b border-white/10 border-r border-white/10 last:border-r-0`}
                  >
                    <span
                      className="text-gray-300 text-xs font-bold uppercase tracking-wide"
                      style={{ fontFamily: '"Courier New", Courier, monospace' }}
                    >
                      {col.label}
                      {col.key === 'profession' || col.key === 'hobby' ? (
                        <span
                          className="ml-1 inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-gray-600 border border-gray-700 text-xs"
                          title="Уровень навыка"
                        >
                          i
                        </span>
                      ) : null}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {players.map((player, rowIndex) => {
                  const isEven = rowIndex % 2 === 0;
                  const isMe = player.id === currentUserId;
                  const chars = player.characteristics as any;
                  const revealedFields: string[] = chars?.revealedFields || [];

                  return (
                    <>
                      <motion.tr
                        key={player.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: player.isKicked ? 0.35 : 1, x: 0 }}
                        transition={{ delay: rowIndex * 0.05 }}
                        className="border-b border-white/8 hover:bg-white/2 transition-colors"
                        style={{
                          background: isEven
                            ? 'rgba(255,255,255,0.015)'
                            : 'rgba(0,0,0,0.2)',
                        }}
                      >
                        {/* Number + Name + Avatar */}
                        <td className="px-3 py-4 border-r border-white/8">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-gray-500 text-xs shrink-0"
                              style={{ fontFamily: '"Courier New", Courier, monospace' }}
                            >
                              {rowIndex + 1}
                            </span>
                            {/* Avatar */}
                            <div
                              className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border border-white/10"
                              style={{
                                background: isMe
                                  ? 'linear-gradient(135deg, rgba(234,179,8,0.3), rgba(245,158,11,0.2))'
                                  : 'rgba(255,255,255,0.06)',
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                                <circle cx="12" cy="7" r="4"/>
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <div
                                className="text-xs font-medium truncate max-w-[80px]"
                                style={{
                                  fontFamily: '"Courier New", Courier, monospace',
                                  color: isMe ? '#EAB308' : player.isKicked ? '#6B7280' : '#E5E7EB',
                                  textDecoration: player.isKicked ? 'line-through' : 'none',
                                }}
                              >
                                {player.name}
                              </div>
                              <div className="text-gray-600 text-xs">
                                {player.isHost ? 'Ведущий' : 'Игрок'}
                              </div>
                              {/* Kick button (host only, not self, not kicked) */}
                              {isHost && !player.isHost && !player.isKicked && (
                                <button
                                  onClick={() => handleKick(player.id)}
                                  className="text-red-500/60 hover:text-red-400 text-xs mt-0.5 transition-colors"
                                  style={{ fontFamily: '"Courier New", Courier, monospace' }}
                                >
                                  выгнать
                                </button>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Characteristic cells */}
                        {CHAR_FIELDS.map((field) => {
                          const value = getFieldValue(player, field);
                          const revealed = isFieldRevealed(player, field);
                          return (
                            <td
                              key={field}
                              className="px-3 py-4 border-r border-white/8 last:border-r-0"
                            >
                              <div className="flex items-start">
                                {revealed && value ? (
                                  <span
                                    className="text-gray-300 text-xs leading-relaxed"
                                    style={{ fontFamily: '"Courier New", Courier, monospace' }}
                                  >
                                    {value}
                                  </span>
                                ) : (
                                  <span className="text-gray-700 text-xs">—</span>
                                )}
                                {/* Lock/unlock button */}
                                {isMe && value && (
                                  <LockButton
                                    playerId={player.id}
                                    field={field}
                                    currentUserId={currentUserId}
                                    isHost={isHost}
                                    revealedFields={revealedFields}
                                    onToggle={(f) => toggleReveal(player.id, f)}
                                  />
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </motion.tr>

                      {/* Expanded characteristics card - currently unused */}
                    </>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface CharacteristicsCardProps {
  player: Player;
  isMe: boolean;
  isHost: boolean;
  revealedFields: string[];
  onToggleReveal: (field: string) => void;
}

export function CharacteristicsCard({ player, isMe, isHost, revealedFields, onToggleReveal }: CharacteristicsCardProps) {
  const chars = player.characteristics as any;
  if (!chars) return null;

  const leftFields = [
    { key: 'gender', label: 'Пол' },
    { key: 'build', label: 'Телосложение' },
    { key: 'humanTrait', label: 'Человеческая черта' },
    { key: 'profession', label: 'Профессия' },
    { key: 'health', label: 'Здоровье' },
  ];

  const rightFields = [
    { key: 'phobia', label: 'Фобия/Страх' },
    { key: 'largeInventory', label: 'Крупный инвентарь' },
    { key: 'backpack', label: 'Рюкзак' },
    { key: 'hobby', label: 'Хобби/Увлечение' },
    { key: 'additionalInfo', label: 'Дополнительное сведение' },
  ];

  const FieldRow = ({ fieldKey, label }: { fieldKey: string; label: string }) => {
    const value = chars[fieldKey] || '—';
    const isRevealed = isMe || isHost || revealedFields.includes(fieldKey);

    return (
      <div className="flex items-center justify-between py-2 border-b border-white/5">
        <span className="text-gray-500 text-xs" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
          {label}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-gray-300 text-xs text-right max-w-[140px]"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}>
            {isRevealed ? value : '???'}
          </span>
          {isMe && (
            <button onClick={() => onToggleReveal(fieldKey)} className="opacity-60 hover:opacity-100">
              {isRevealed ? (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="grid grid-cols-2 gap-6 p-4 rounded-xl border border-white/8"
      style={{ background: 'rgba(255,255,255,0.03)' }}
    >
      <div>
        {leftFields.map(f => <FieldRow key={f.key} fieldKey={f.key} label={f.label} />)}
      </div>
      <div>
        {rightFields.map(f => <FieldRow key={f.key} fieldKey={f.key} label={f.label} />)}
      </div>
    </motion.div>
  );
}
