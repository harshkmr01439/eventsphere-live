import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Lock, ShieldCheck, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import LoadingSkeleton from './LoadingSkeleton';

export default function ProtectedRoute({ children, allowedRole }) {
  const { user, authLoading, verifyOrganiserPin, logout } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  if (authLoading) {
    return <LoadingSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === 'Organiser' ? '/organiser' : '/events'}
        replace
      />
    );
  }

  if (allowedRole === 'Organiser' && !user.organiserVerified) {
    const handleUnlock = async (e) => {
      e.preventDefault();
      setVerifying(true);
      setError('');
      const res = await verifyOrganiserPin(pin);
      setVerifying(false);
      if (!res.ok) {
        setError(res.message);
      } else {
        setPin('');
      }
    };

    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/10 backdrop-blur-2xl p-8 text-white shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 to-indigo-500 shadow-lg shadow-indigo-500/30">
            <Lock className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-center text-2xl font-bold tracking-tight">
            Organiser Security Gate
          </h2>
          <p className="mt-1.5 text-center text-sm text-indigo-200/80">
            Enter your server-verified 4-digit Organiser Security PIN to unlock.
          </p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1.5">
                Security PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                autoFocus
                className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center font-mono text-xl tracking-[0.5em] text-white placeholder-white/40 focus:border-fuchsia-400 focus:outline-none focus:ring-2 focus:ring-fuchsia-400/30"
              />
            </div>

            <button
              type="submit"
              disabled={verifying}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-fuchsia-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/30 hover:brightness-110 transition-all disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {verifying ? 'Verifying...' : 'Unlock Organiser Portal'}
            </button>
          </form>

          <button
            type="button"
            onClick={logout}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 py-2 text-xs font-medium text-indigo-200 hover:bg-white/10 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out and switch account
          </button>
        </div>
      </div>
    );
  }

  return children;
}
