import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

interface AuthScreenProps {
  onLogin: (user: { id: string; name: string }) => void;
}

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (e.target.value.length >= 2) {
      setShowPassword(true);
    } else {
      setShowPassword(false);
      setShowCode(false);
    }
  };

  const handlePasswordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && password.length >= 4) {
      setShowCode(true);
      setTimeout(() => codeRefs.current[0]?.focus(), 300);
    }
  };

  const handlePasswordBlur = () => {
    if (password.length >= 4) {
      setShowCode(true);
    }
  };

  const handleCodeChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);
    if (digit && index < 5) {
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
  };

  const handleLogin = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 6) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/auth/login', {
        name: name.trim(),
        password,
        secretCode: fullCode,
      });
      if (res.data.success) {
        onLogin(res.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  const isCodeComplete = code.every(d => d !== '');

  return (
    <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden">
      {/* Animated Snake-like wavy background */}
      <div className="absolute inset-0 z-0 bg-[#0f0f0f]">
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 1440 900">
          <defs>
            <linearGradient id="snakeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#000000" />
              <stop offset="50%" stopColor="#0a0a0a" />
              <stop offset="100%" stopColor="#000000" />
            </linearGradient>
            <filter id="blurFilter">
              <feGaussianBlur in="SourceGraphic" stdDeviation="20" />
            </filter>
          </defs>
          
          {/* Bottom Snake Wave */}
          <motion.path
            d="M0,900 L1440,900 L1440,500 C1200,600 1000,300 700,500 C400,700 200,400 0,600 Z"
            fill="black"
            initial={false}
            animate={{
              d: [
                "M0,900 L1440,900 L1440,500 C1200,600 1000,300 700,500 C400,700 200,400 0,600 Z",
                "M0,900 L1440,900 L1440,550 C1200,650 1000,350 700,550 C400,750 200,450 0,650 Z",
                "M0,900 L1440,900 L1440,500 C1200,600 1000,300 700,500 C400,700 200,400 0,600 Z",
              ]
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Top Snake Wave */}
          <motion.path
            d="M0,0 L1440,0 L1440,400 C1200,300 1000,600 700,400 C400,200 200,500 0,300 Z"
            fill="black"
            initial={false}
            animate={{
              d: [
                "M0,0 L1440,0 L1440,400 C1200,300 1000,600 700,400 C400,200 200,500 0,300 Z",
                "M0,0 L1440,0 L1440,350 C1200,250 1000,550 700,350 C400,150 200,450 0,250 Z",
                "M0,0 L1440,0 L1440,400 C1200,300 1000,600 700,400 C400,200 200,500 0,300 Z",
              ]
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Transparent edges blur effect */}
          <rect width="100%" height="100%" fill="none" stroke="black" strokeWidth="100" filter="url(#blurFilter)" opacity="0.5" />
        </svg>
      </div>

      {/* Central grey area "container" */}
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        <div 
          className="w-[90%] h-[80%] bg-neutral-900/40 rounded-[60px]"
          style={{ 
            backdropFilter: 'blur(5px)',
            boxShadow: '0 0 100px rgba(0,0,0,0.5)'
          }}
        />
      </div>

      {/* Main card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-sm mx-4"
      >
        {/* Card with glassmorphism */}
        <div
          className="rounded-2xl p-8 border border-white/10"
          style={{
            background: 'rgba(28, 28, 28, 0.85)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            boxShadow: '0 25px 60px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          {/* Prison title */}
          <div className="text-center mb-8">
            <motion.h1
              initial={{ letterSpacing: '0.1em' }}
              animate={{ letterSpacing: ['0.1em', '0.15em', '0.1em'] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="text-white font-black uppercase mb-1"
              style={{
                fontFamily: '"Courier New", Courier, monospace',
                fontSize: '2rem',
                textShadow: '0 0 30px rgba(255,255,255,0.2), 2px 2px 0 rgba(0,0,0,0.5)',
                letterSpacing: '0.12em',
                fontWeight: 900,
                filter: 'url(#roughen)',
              }}
            >
              ТЮРЬМА
            </motion.h1>
            <div className="flex items-center justify-center gap-2 mb-1">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-yellow-500/40 to-transparent" />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EAB308" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-yellow-500/40 to-transparent" />
            </div>
            <p
              className="text-gray-400 text-sm tracking-[0.3em] uppercase"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              ОНЛАЙН
            </p>
          </div>

          {/* Name input */}
          <div className="space-y-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                placeholder="Введите ваше имя"
                maxLength={20}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-600 text-sm outline-none focus:border-yellow-500/50 focus:bg-white/8 transition-all"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              />
            </div>

            {/* Password input */}
            <AnimatePresence>
              {showPassword && (
                <motion.div
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -10, height: 0 }}
                  className="relative"
                >
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    onKeyDown={handlePasswordKeyDown}
                    onBlur={handlePasswordBlur}
                    placeholder="Введите ваш пароль"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-600 text-sm outline-none focus:border-yellow-500/50 transition-all"
                    style={{ fontFamily: '"Courier New", Courier, monospace' }}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Secret code input */}
            <AnimatePresence>
              {showCode && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <p className="text-gray-500 text-xs text-center mb-3 tracking-wider uppercase" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                    Секретный код (6 цифр)
                  </p>
                  <div className="flex gap-2 justify-center">
                    {code.map((digit, i) => (
                      <motion.input
                        key={i}
                        ref={el => { codeRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handleCodeChange(i, e.target.value)}
                        onKeyDown={e => handleCodeKeyDown(i, e)}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.05 }}
                        className="w-10 h-12 text-center bg-white/5 border border-white/10 rounded-lg text-white text-lg font-bold outline-none focus:border-yellow-500/60 focus:bg-white/8 transition-all"
                        style={{ fontFamily: '"Courier New", Courier, monospace' }}
                      />
                    ))}
                  </div>

                  <AnimatePresence>
                    {isCodeComplete && (
                      <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        onClick={handleLogin}
                        disabled={loading}
                        className="w-full mt-4 py-3 rounded-xl font-bold text-black text-sm uppercase tracking-widest transition-all relative overflow-hidden"
                        style={{
                          background: loading ? '#6B7280' : 'linear-gradient(135deg, #EAB308, #F59E0B)',
                          fontFamily: '"Courier New", Courier, monospace',
                          boxShadow: loading ? 'none' : '0 4px 20px rgba(234,179,8,0.4)',
                        }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        {loading ? (
                          <span className="flex items-center justify-center gap-2">
                            <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                            </motion.span>
                            Проверка...
                          </span>
                        ) : 'ВОЙТИ'}
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-red-400 text-xs text-center"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
              >
                {error}
              </motion.p>
            )}
          </div>
        </div>

        {/* Bottom hint */}
        <p className="text-center text-gray-700 text-xs mt-4" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
          Новый аккаунт создаётся автоматически
        </p>
      </motion.div>
    </div>
  );
}
