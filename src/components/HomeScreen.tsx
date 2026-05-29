import React, { useRef } from 'react';
import { motion } from 'framer-motion';

interface HomeScreenProps {
  user: { id: string; name: string };
  onCreateGame: () => void;
  onJoinGame: (lobbyId: string) => void;
}

const RULES = [
  { icon: '⚖️', title: 'Цель игры', text: 'Убедить других игроков, что именно ты заслуживаешь место в убежище. Нужно не попасть в тюрьму!' },
  { icon: '👥', title: 'Количество игроков', text: 'Минимум 4, максимум 10 участников. Количество мест в тюрьме равно числу игроков — все войдут, но не все выйдут.' },
  { icon: '🎭', title: 'Характеристики', text: 'Каждый получает уникального персонажа: пол, возраст, профессию, здоровье, хобби, фобию и инвентарь.' },
  { icon: '🔓', title: 'Раскрытие карт', text: 'Игроки по очереди раскрывают свои характеристики. Решай сам — что показать, а что скрыть.' },
  { icon: '🗳️', title: 'Голосование', text: 'Ведущий запускает голосование. Все игроки выбирают, кого отправить в тюрьму. Большинство голосов решает судьбу.' },
  { icon: '🏆', title: 'Победа', text: 'Побеждает тот, кто остался вне тюрьмы. Используй логику, харизму и хитрость!' },
];

export default function HomeScreen({ user, onCreateGame, onJoinGame }: HomeScreenProps) {
  const rulesRef = useRef<HTMLDivElement>(null);
  const [joinId, setJoinId] = React.useState('');
  const [showJoin, setShowJoin] = React.useState(false);

  const scrollToRules = () => {
    rulesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center p-4">
        {/* Animated Snake-like wavy background hugging the center */}
        <div className="absolute inset-0 z-0 bg-neutral-900">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 1440 900">
            <defs>
              <filter id="heroBlur">
                <feGaussianBlur in="SourceGraphic" stdDeviation="40" />
              </filter>
            </defs>
            
            {/* Large Black Snake Wrap */}
            <motion.path
              d="M0,0 L1440,0 L1440,900 L0,900 Z M100,100 C300,50 1100,50 1340,100 C1400,300 1400,600 1340,800 C1100,850 300,850 100,800 C40,600 40,300 100,100 Z"
              fill="black"
              fillRule="evenodd"
              animate={{
                d: [
                  "M0,0 L1440,0 L1440,900 L0,900 Z M100,100 C300,50 1100,50 1340,100 C1400,300 1400,600 1340,800 C1100,850 300,850 100,800 C40,600 40,300 100,100 Z",
                  "M0,0 L1440,0 L1440,900 L0,900 Z M120,120 C320,70 1120,70 1320,120 C1380,320 1380,580 1320,780 C1120,830 320,830 120,780 C60,580 60,320 120,120 Z",
                  "M0,0 L1440,0 L1440,900 L0,900 Z M100,100 C300,50 1100,50 1340,100 C1400,300 1400,600 1340,800 C1100,850 300,850 100,800 C40,600 40,300 100,100 Z",
                ]
              }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>

        {/* Central Card with Image */}
        <div className="relative z-10 w-full max-w-5xl h-[80vh] rounded-[40px] overflow-hidden border border-white/5 shadow-2xl flex flex-col items-center justify-center">

          {/* Prison image */}
          <div
            className="absolute inset-0 z-0"
            style={{
              backgroundImage: 'url(/prison-hero.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />
          {/* Dark overlay on image edges */}
          <div
            className="absolute inset-0 z-1"
            style={{
              background: 'radial-gradient(ellipse 70% 60% at 50% 50%, transparent 0%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0.95) 100%)',
            }}
          />

          {/* Content */}
          <div className="relative z-10 text-center px-4">
          <motion.h1
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-white font-black uppercase mb-2"
            style={{
              fontFamily: '"Courier New", Courier, monospace',
              fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
              textShadow: '0 0 40px rgba(255,255,255,0.15), 3px 3px 0 rgba(0,0,0,0.8)',
              letterSpacing: '0.1em',
            }}
          >
            ТЮРЬМА ОНЛАЙН
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-gray-400 text-sm tracking-widest uppercase mb-12"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            Привет, <span className="text-yellow-400">{user.name}</span>
          </motion.p>

          {/* Action buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-wrap gap-4 justify-center items-center"
          >
            <motion.button
              onClick={onCreateGame}
              whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(234,179,8,0.5)' }}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-4 rounded-2xl font-bold text-black text-lg uppercase tracking-wider"
              style={{
                background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
                fontFamily: '"Courier New", Courier, monospace',
                boxShadow: '0 4px 30px rgba(234,179,8,0.3)',
              }}
            >
              <span className="flex items-center gap-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v8M8 12h8"/>
                </svg>
                Создать игру
              </span>
            </motion.button>

            <motion.button
              onClick={scrollToRules}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-4 rounded-2xl font-bold text-gray-300 text-sm uppercase tracking-wider border border-white/20"
              style={{
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(10px)',
                fontFamily: '"Courier New", Courier, monospace',
              }}
            >
              <span className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                </svg>
                Правила
              </span>
            </motion.button>
          </motion.div>

          {/* Join game */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
            className="mt-6"
          >
            {!showJoin ? (
              <button
                onClick={() => setShowJoin(true)}
                className="text-gray-600 text-xs underline hover:text-gray-400 transition-colors"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                Войти по ссылке / ID комнаты
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="flex gap-2 justify-center mt-2"
              >
                <input
                  type="text"
                  value={joinId}
                  onChange={e => setJoinId(e.target.value.replace(/\D/g, ''))}
                  placeholder="ID комнаты"
                  maxLength={8}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm outline-none focus:border-yellow-500/50 w-40"
                  style={{ fontFamily: '"Courier New", Courier, monospace' }}
                />
                <button
                  onClick={() => joinId.length >= 6 && onJoinGame(joinId)}
                  className="px-4 py-2 rounded-xl bg-yellow-500 text-black font-bold text-sm"
                  style={{ fontFamily: '"Courier New", Courier, monospace' }}
                >
                  Войти
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2">
            <path d="M7 13l5 5 5-5M7 6l5 5 5-5"/>
          </svg>
        </motion.div>
      </section>

      {/* Rules Section */}
      <section ref={rulesRef} className="bg-black py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center text-white text-3xl font-black uppercase mb-2 tracking-wider"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            Правила игры
          </motion.h2>
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-yellow-500 to-transparent mx-auto mb-12" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {RULES.map((rule, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="rounded-2xl p-6 border border-white/8"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <div className="text-2xl mb-3">{rule.icon}</div>
                <h3
                  className="text-yellow-400 font-bold text-sm uppercase tracking-wider mb-2"
                  style={{ fontFamily: '"Courier New", Courier, monospace' }}
                >
                  {rule.title}
                </h3>
                <p className="text-gray-400 text-sm leading-relaxed">{rule.text}</p>
              </motion.div>
            ))}
          </div>

          {/* Play button at rules section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mt-12"
          >
            <motion.button
              onClick={onCreateGame}
              whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(234,179,8,0.5)' }}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-4 rounded-2xl font-black text-black text-xl uppercase tracking-wider"
              style={{
                background: 'linear-gradient(135deg, #EAB308, #F59E0B)',
                fontFamily: '"Courier New", Courier, monospace',
              }}
            >
              ИГРАТЬ
            </motion.button>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
