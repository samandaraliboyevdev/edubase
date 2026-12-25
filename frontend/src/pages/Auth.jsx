import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiCheck,
  FiArrowRight,
  FiShield,
  FiClock
} from 'react-icons/fi';
import api from '../api';

function LuxuryInput({
  label,
  type = 'text',
  value,
  onChange,
  icon: Icon,
  required = false,
  isPassword = false,
  disabled = false
}) {
  const [focused, setFocused] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const active = focused || value.length > 0;
  const inputType = isPassword ? (showPass ? 'text' : 'password') : type;

  return (
    <div
      className={`relative flex items-center rounded-2xl border transition-all duration-300 ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      } ${
        focused
          ? 'bg-[#091833] border-sky-400/60 shadow-[0_0_24px_-6px_rgba(37,99,235,0.45)]'
          : 'bg-[#050e1f]/90 border-blue-950/90 hover:border-blue-800/60'
      }`}
    >
      <span className={`pl-4 transition-colors duration-300 ${focused ? 'text-sky-400' : 'text-slate-500'}`}>
        <Icon size={18} />
      </span>

      <div className="relative flex-1 min-w-0">
        <input
          type={inputType}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder=" "
          style={{ outline: 'none', boxShadow: 'none' }}
          className="w-full bg-transparent border-0 outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none px-3.5 pt-5 pb-2.5 text-[15px] text-slate-100 rounded-r-2xl"
        />
        <label
          className={`pointer-events-none absolute left-3.5 transition-all duration-200 ease-out origin-left ${
            active
              ? 'top-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-400'
              : 'top-3.5 text-[14px] text-slate-500'
          }`}
        >
          {label}
        </label>
      </div>

      {isPassword && (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShowPass(s => !s)}
          style={{ outline: 'none', boxShadow: 'none' }}
          className="pr-4 pl-2 text-slate-500 hover:text-sky-300 border-0 outline-none ring-0 focus:outline-none focus:ring-0 transition-colors cursor-pointer"
        >
          {showPass ? <FiEyeOff size={17} /> : <FiEye size={17} />}
        </button>
      )}
    </div>
  );
}

function OtpBoxes({ value, onChange, disabled }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const handleChange = (idx, char) => {
    const clean = char.replace(/\D/g, '');
    if (!clean) return;
    const next = [...digits];
    next[idx] = clean[clean.length - 1];
    onChange(next.join(''));
    if (idx < 5) inputsRef.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      const next = [...digits];
      if (digits[idx]) {
        next[idx] = '';
        onChange(next.join(''));
      } else if (idx > 0) {
        next[idx - 1] = '';
        onChange(next.join(''));
        inputsRef.current[idx - 1]?.focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      onChange(pasted);
      inputsRef.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  return (
    <div className={`grid grid-cols-6 gap-2.5 ${disabled ? 'opacity-50 pointer-events-none' : ''}`} onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={el => (inputsRef.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          disabled={disabled}
          style={{ outline: 'none', boxShadow: 'none' }}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          className={`h-14 w-full rounded-2xl text-center text-xl font-bold font-mono transition-all duration-200 focus:outline-none border ${
            d
              ? 'bg-[#0b1d3d] border-sky-400/60 text-sky-200'
              : 'bg-[#050e1f] border-blue-950 text-white focus:border-sky-400/60 focus:bg-[#091833]'
          }`}
        />
      ))}
    </div>
  );
}

function ShimmerButton({ children, loading, disabled, type = 'submit' }) {
  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      whileHover={{ scale: disabled || loading ? 1 : 1.012 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      className="relative group w-full py-3.5 rounded-2xl overflow-hidden font-semibold text-[15px] text-white bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 bg-[length:200%_100%] hover:bg-right transition-all duration-500 shadow-[0_12px_30px_-10px_rgba(37,99,235,0.6)] disabled:opacity-40 disabled:shadow-none cursor-pointer"
    >
      <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      <span className="relative z-10 flex items-center justify-center gap-2">
        {loading ? (
          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          children
        )}
      </span>
    </motion.button>
  );
}

export default function Auth({ onAuthSuccess, notify }) {
  const [mode, setMode] = useState('login');
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [timer, setTimer] = useState(0);
  const [loading, setLoading] = useState(false);

  const [lockUntil, setLockUntil] = useState(() => {
    const saved = localStorage.getItem('authLockUntil');
    return saved && Number(saved) > Date.now() ? Number(saved) : null;
  });
  const [lockSeconds, setLockSeconds] = useState(() => {
    const saved = localStorage.getItem('authLockUntil');
    return saved && Number(saved) > Date.now() ? Math.ceil((Number(saved) - Date.now()) / 1000) : 0;
  });

  const isLocked = lockSeconds > 0;

  useEffect(() => {
    if (!lockUntil) return;
    const interval = setInterval(() => {
      const left = Math.ceil((lockUntil - Date.now()) / 1000);
      if (left <= 0) {
        setLockUntil(null);
        setLockSeconds(0);
        localStorage.removeItem('authLockUntil');
      } else {
        setLockSeconds(left);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockUntil]);

  useEffect(() => {
    const modeTitles = {
      login: 'LOGIN',
      register: 'REGISTER',
      reset: 'RESET'
    };
    document.title = `Edu Base | ${modeTitles[mode] || 'Login'}`;
  }, [mode]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer(prev => prev - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const formatLockTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const applyLock = (untilTimestamp) => {
    setLockUntil(untilTimestamp);
    setLockSeconds(Math.ceil((untilTimestamp - Date.now()) / 1000));
    localStorage.setItem('authLockUntil', String(untilTimestamp));
  };

  const handleEmail = (val) => setEmail(val.replace(/[^a-zA-Z0-9@.]/g, ''));

  const switchMode = (newMode) => {
    if (isLocked) return;
    setMode(newMode);
    setStep(1);
    setOtp('');
    setPassword('');
    setConfirmPassword('');
    setTimer(0);
  };

  const rules = [
    { label: '8-25 chars', ok: password.length >= 8 && password.length <= 25 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
    { label: 'Symbol _-/?.,$*', ok: /[_\-/?.,$*]/.test(password) }
  ];

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.removeItem('authLockUntil');
      localStorage.setItem('token', data.token);
      notify('Welcome back');
      onAuthSuccess();
    } catch (err) {
      const resData = err.response?.data;
      if (err.response?.status === 429 && resData?.lockUntil) {
        applyLock(resData.lockUntil);
      }
      notify(resData?.message || 'Sign in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/auth/register/send-otp' : '/auth/reset/send-otp';
      const { data } = await api.post(endpoint, { email });
      notify(data.message || 'Verification code sent');
      setStep(2);
      setTimer(60);
    } catch (err) {
      notify(err.response?.data?.message || 'Could not send code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    if (otp.length !== 6) return notify('Enter 6 digits', 'error');
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/auth/register/verify-otp' : '/auth/reset/verify-otp';
      await api.post(endpoint, { email, otp });
      setStep(3);
      notify('Code verified');
    } catch (err) {
      notify(err.response?.data?.message || 'Invalid code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/auth/register/complete' : '/auth/reset/complete';
      const payload = mode === 'register'
        ? { email, password, confirmPassword }
        : { email, otp, password, confirmPassword };
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem('token', data.token);
      notify('All set');
      onAuthSuccess();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to complete', 'error');
    } finally {
      setLoading(false);
    }
  };

  const viewKey = `${mode}-${step}`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#02060f] p-4 relative overflow-hidden">
      <div className="w-[36rem] h-[36rem] rounded-full bg-blue-700/15 blur-[130px] absolute -top-44 -left-36 pointer-events-none" />
      <div className="w-[30rem] h-[30rem] rounded-full bg-sky-600/10 blur-[130px] absolute -bottom-36 -right-28 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[430px] rounded-[30px] bg-[#050c1b]/95 backdrop-blur-2xl border border-blue-900/50 p-7 sm:p-8 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] relative z-10 overflow-hidden"
      >
        <div className="relative flex items-center justify-center mb-7">
          <span className="font-bold text-xl text-white tracking-[0.2em]">EDU BASE</span>

          {mode !== 'login' && !isLocked && (
            <span className="absolute right-0 inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#091833] border border-sky-500/25 text-sky-300">
              <FiShield size={12} /> {step}/3
            </span>
          )}
        </div>

        {isLocked ? (
          <div className="py-10 px-4 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <FiClock size={30} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Auth Locked</h3>
              <p className="text-sm text-slate-400 mt-1">Too many failed attempts. Please wait:</p>
            </div>
            <div className="text-4xl font-mono font-bold tracking-widest text-rose-300">
              {formatLockTime(lockSeconds)}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 p-1 rounded-2xl bg-[#030813] border border-blue-950 mb-7">
              {[
                ['login', 'Login'],
                ['register', 'Register'],
                ['reset', 'Reset']
              ].map(([id, label]) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchMode(id)}
                    className={`relative py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active ? 'text-sky-200' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="navPill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-[#0b1c3a] border border-sky-400/35 shadow-inner"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {mode === 'login' && (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleLogin}
                  className="space-y-4"
                >
                  <LuxuryInput
                    label="Gmail"
                    icon={FiMail}
                    value={email}
                    onChange={e => handleEmail(e.target.value)}
                    required
                  />
                  <LuxuryInput
                    label="Password"
                    icon={FiLock}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    isPassword
                    required
                  />
                  <div className="pt-2">
                    <ShimmerButton loading={loading}>
                      <span>Sign In</span>
                      <FiArrowRight size={17} />
                    </ShimmerButton>
                  </div>
                </motion.form>
              )}

              {mode !== 'login' && step === 1 && (
                <motion.form
                  key={viewKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleSendOtp}
                  className="space-y-4"
                >
                  <LuxuryInput
                    label="Gmail address"
                    icon={FiMail}
                    value={email}
                    onChange={e => handleEmail(e.target.value)}
                    required
                  />
                  <div className="pt-2">
                    <ShimmerButton loading={loading}>
                      <span>Send Code</span>
                      <FiArrowRight size={17} />
                    </ShimmerButton>
                  </div>
                </motion.form>
              )}

              {mode !== 'login' && step === 2 && (
                <motion.form
                  key={viewKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleVerifyOtp}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-[#091833] overflow-hidden">
                      <div
                        style={{ width: `${(timer / 60) * 100}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${timer > 10 ? 'bg-sky-400' : 'bg-rose-400'}`}
                      />
                    </div>
                    <span className={`text-xs font-mono font-semibold w-8 text-right ${timer > 10 ? 'text-sky-300' : 'text-rose-400'}`}>
                      {timer}s
                    </span>
                  </div>

                  <OtpBoxes value={otp} onChange={setOtp} />

                  <ShimmerButton loading={loading} disabled={timer === 0 || otp.length !== 6}>
                    <span>Verify Code</span>
                    <FiArrowRight size={17} />
                  </ShimmerButton>

                  {timer === 0 && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="w-full py-1 text-xs font-semibold text-sky-400 hover:text-sky-300 transition cursor-pointer"
                    >
                      Resend code
                    </button>
                  )}
                </motion.form>
              )}

              {mode !== 'login' && step === 3 && (
                <motion.form
                  key={viewKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleComplete}
                  className="space-y-4"
                >
                  <LuxuryInput
                    label="New password"
                    icon={FiLock}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    isPassword
                    required
                  />
                  <LuxuryInput
                    label="Confirm password"
                    icon={FiLock}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    isPassword
                    required
                  />

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    {rules.map(r => (
                      <div
                        key={r.label}
                        className={`flex items-center gap-1.5 text-[11px] px-3 py-2 rounded-xl border transition-all duration-300 ${
                          r.ok
                            ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-300'
                            : 'bg-[#050e1f] border-blue-950 text-slate-500'
                        }`}
                      >
                        <FiCheck size={12} className="shrink-0" />
                        <span className="truncate">{r.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1">
                    <ShimmerButton loading={loading}>
                      <span>Finish</span>
                      <FiArrowRight size={17} />
                    </ShimmerButton>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </>
        )}
      </motion.div>
    </div>
  );
}