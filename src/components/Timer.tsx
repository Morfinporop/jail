import { motion } from 'framer-motion';

interface TimerProps {
  seconds: number;
}

export default function Timer({ seconds }: TimerProps) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const display = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isLow = seconds <= 10;

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
    >
      <div
        className="px-6 py-3 rounded-2xl border border-white/10"
        style={{
          background: isLow
            ? 'linear-gradient(135deg, rgba(239,68,68,0.3), rgba(220,38,38,0.2))'
            : 'linear-gradient(135deg, rgba(234,179,8,0.25), rgba(245,158,11,0.15))',
          backdropFilter: 'blur(20px)',
          boxShadow: isLow
            ? '0 4px 30px rgba(239,68,68,0.3)'
            : '0 4px 30px rgba(234,179,8,0.2)',
        }}
      >
        <motion.span
          animate={isLow ? { scale: [1, 1.1, 1] } : {}}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="font-black text-2xl tabular-nums"
          style={{
            fontFamily: '"Courier New", Courier, monospace',
            color: isLow ? '#EF4444' : '#EAB308',
          }}
        >
          {display}
        </motion.span>
      </div>
    </motion.div>
  );
}
