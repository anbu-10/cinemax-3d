import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clapperboard, KeyRound, Lock, Mail, MapPin, Phone, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';

export const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as Mode) || 'login';
  const redirect = searchParams.get('redirect') || '/';

  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [resetToken, setResetToken] = useState('');
  const [devResetHint, setDevResetHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login, register, setSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        showToast({ type: 'success', title: `Welcome back, ${user.name.split(' ')[0]}!` });
        navigate(redirect);
      } else if (mode === 'signup') {
        const user = await register({ name, email, password, phone, city });
        showToast({ type: 'success', title: 'Account created!', message: `Welcome to CINEMAX 3D, ${user.name.split(' ')[0]}.` });
        navigate(redirect);
      } else if (mode === 'forgot') {
        const res = await api.forgotPassword(email);
        showToast({ type: 'success', title: 'Reset request received', message: res.message });
        if (res.devResetToken) {
          setDevResetHint(res.devResetToken);
          setResetToken(res.devResetToken);
        }
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await api.resetPassword({ token: resetToken, password });
        setSession(res.token, res.user);
        showToast({ type: 'success', title: 'Password updated!', message: 'You are now signed in.' });
        navigate(redirect);
      }
    } catch (err) {
      showToast({ type: 'error', title: 'Authentication failed', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-3xl p-7 sm:p-8 glow-border space-y-6"
      >
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-pink-500 to-orange-500 shadow-glow-purple">
            <Clapperboard className="h-6 w-6 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            {mode === 'login' && 'Welcome Back'}
            {mode === 'signup' && 'Create Your Account'}
            {mode === 'forgot' && 'Forgot Password'}
            {mode === 'reset' && 'Set New Password'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {mode === 'login' && 'Sign in to book 3D cinema tickets & manage reservations'}
            {mode === 'signup' && 'Join CINEMAX 3D for instant booking & exclusive offers'}
            {mode === 'forgot' && 'Enter your email to generate a secure reset token'}
            {mode === 'reset' && 'Enter your reset token and new password'}
          </p>
        </div>

        {(mode === 'login' || mode === 'signup') && (
          <div className="grid grid-cols-2 rounded-xl bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-lg py-2 text-xs font-bold transition-all ${
                mode === 'login' ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`rounded-lg py-2 text-xs font-bold transition-all ${
                mode === 'signup' ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {devResetHint && mode === 'reset' && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <p className="font-semibold">Dev Reset Token (no SMTP configured):</p>
            <code className="block break-all mt-1 text-white">{devResetHint}</code>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="relative">
              <UserIcon className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="input-cinemax pl-10"
              />
            </div>
          )}

          {mode !== 'reset' && (
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="input-cinemax pl-10"
              />
            </div>
          )}

          {mode === 'reset' && (
            <div className="relative">
              <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Reset Token"
                className="input-cinemax pl-10 font-mono text-xs"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                minLength={mode === 'login' ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Password' : 'Password (min 8 characters)'}
                className="input-cinemax pl-10"
              />
            </div>
          )}

          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone (opt)"
                  className="input-cinemax pl-9"
                />
              </div>
              <div className="relative">
                <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select value={city} onChange={(e) => setCity(e.target.value)} className="input-cinemax pl-9">
                  {['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'].map((c) => (
                    <option key={c} value={c} className="bg-[#0d0b1a]">{c}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-cinemax w-full py-3">
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : mode === 'forgot'
              ? 'Send Reset Link'
              : 'Reset Password'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400 space-y-2">
          {mode === 'login' && (
            <button onClick={() => setMode('forgot')} className="text-purple-300 hover:text-white hover:underline">
              Forgot your password?
            </button>
          )}
          {(mode === 'forgot' || mode === 'reset') && (
            <button onClick={() => setMode('login')} className="text-purple-300 hover:text-white hover:underline">
              Back to Login
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
