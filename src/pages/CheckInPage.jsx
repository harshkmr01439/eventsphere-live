import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  QrCode,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/StatusBadge';

export default function CheckInPage() {
  const { registrations, events, checkInByTicketId } = useApp();
  const [ticketInput, setTicketInput] = useState('');
  const [result, setResult] = useState(null);

  const confirmedTickets = registrations
    .filter((r) => r.status === 'Confirmed')
    .slice(0, 5);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await checkInByTicketId(ticketInput);
    setResult(res);
    if (res.ok) {
      setTicketInput('');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/organiser"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-lg shadow-slate-200/50">
        <div className="flex items-center gap-3.5 mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white shadow-md shadow-indigo-500/30">
            <QrCode className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Attendee Check-In
            </h1>
            <p className="text-sm text-slate-500">
              Enter or paste a participant&apos;s Ticket ID to mark them as Checked-in.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value)}
              placeholder="Enter Ticket ID (e.g. EVT-CAI101)"
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-mono text-sm uppercase text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:brightness-110 transition-all"
            >
              Check In
            </button>
          </div>
        </form>

        {result && (
          <div
            className={`mt-6 rounded-xl border p-4 ${
              result.ok
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-rose-200 bg-rose-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.ok ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p
                  className={`text-sm font-semibold ${
                    result.ok ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  {result.message}
                </p>
                {result.registration && (
                  <div className="mt-2 rounded-lg bg-white/80 p-3 text-xs text-slate-700 space-y-1 border border-slate-200/60">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">
                        {result.registration.name}
                      </span>
                      <StatusBadge label={result.registration.status} />
                    </div>
                    <p className="text-slate-500">{result.registration.email}</p>
                    {result.event && (
                      <p className="font-medium text-indigo-700">
                        Event: {result.event.title}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {confirmedTickets.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Pending Confirmed Tickets (Click to fill)
            </div>
            <div className="flex flex-wrap gap-2">
              {confirmedTickets.map((reg) => {
                const evt = events.find((e) => e.id === reg.eventId);
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setTicketInput(reg.ticketId)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs hover:bg-indigo-50 hover:border-indigo-200 transition-colors"
                  >
                    <span className="font-mono font-bold text-indigo-700">
                      {reg.ticketId}
                    </span>
                    <span className="text-slate-500 ml-1.5">
                      • {reg.name} ({evt?.title?.slice(0, 18) || 'Event'})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
