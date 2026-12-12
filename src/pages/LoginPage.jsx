import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CalendarHeart,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { user, login } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Participant');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === 'Organiser' ? '/organiser' : '/events'}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (role === 'Organiser' && !pin.trim()) {
      setError('Please enter the Organiser Security PIN.');
      return;
    }

    setSubmitting(true);
    setError('');
    const res = await login({ name, email, role, pin: pin.trim() });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.message);
      return;
    }

    navigate(role === 'Organiser' ? '/organiser' : '/events');
  };

  const fillDemo = (demoName, demoEmail, demoRole) => {
    setName(demoName);
    setEmail(demoEmail);
    setRole(demoRole);
    setPin('');
    setError('');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex items-center justify-center p-4">
      {/* Ambient glowing orbs */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-500/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[32rem] w-[32rem] rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="relative w-full max-w-md rounded-3xl border border-white/15 bg-white/95 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl shadow-indigo-950/50">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-lg shadow-indigo-500/35 mb-3">
            <CalendarHeart className="h-7 w-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-2">
            <Sparkles className="h-3 w-3" />
            Next-Gen Event Platform
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Event
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
              Sphere
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Sign in to explore events, unlock QR passes, or manage productions.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ananya Sharma"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. ananya@example.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Select Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setRole('Participant');
                  setError('');
                }}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition-all ${
                  role === 'Participant'
                    ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-cyan-50 text-indigo-700 ring-2 ring-indigo-500/25 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="h-5 w-5" />
                <span className="text-sm font-bold">Participant</span>
                <span className="text-[11px] text-slate-500">
                  Browse & register
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('Organiser');
                  setError('');
                }}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition-all ${
                  role === 'Organiser'
                    ? 'border-purple-500 bg-gradient-to-br from-purple-50 to-fuchsia-50 text-purple-700 ring-2 ring-purple-500/25 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Briefcase className="h-5 w-5" />
                <span className="text-sm font-bold">Organiser</span>
                <span className="text-[11px] text-slate-500">
                  PIN Protected
                </span>
              </button>
            </div>
          </div>

          {role === 'Organiser' && (
            <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50/90 to-fuchsia-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-800">
                  <Lock className="h-3.5 w-3.5 text-purple-600" />
                  Organiser Security PIN
                </label>
                <span className="text-[11px] font-semibold text-purple-600">
                  Required
                </span>
              </div>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter 4-digit PIN"
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 pr-10 font-mono text-sm tracking-widest text-slate-900 placeholder-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600"
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60 ${
              role === 'Organiser'
                ? 'bg-gradient-to-r from-purple-600 via-violet-600 to-fuchsia-600 shadow-purple-500/30'
                : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 shadow-indigo-500/30'
            }`}
          >
            {submitting ? 'Verifying...' : `Continue as ${role}`}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-2.5">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                fillDemo('Ananya Sharma', 'ananya@example.com', 'Participant')
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
            >
              Demo Participant
            </button>
            <button
              type="button"
              onClick={() =>
                fillDemo('Aarav Mehta', 'organiser@eventsphere.io', 'Organiser')
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-purple-200 hover:bg-purple-50 hover:text-purple-700 transition-colors"
            >
              Demo Organiser
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
