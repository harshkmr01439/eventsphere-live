import { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Calendar,
  CalendarPlus,
  Clock,
  MapPin,
  Ticket,
  XCircle,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  downloadIcsFile,
  formatDate,
  formatTime,
  formatDateTime,
  getWaitlistPosition,
} from '../utils/helpers';
import StatusBadge from '../components/StatusBadge';

export default function MyRegistrationsPage() {
  const { user, events, registrations, cancelRegistration } = useApp();
  const [banner, setBanner] = useState(null);

  const myRegs = registrations
    .filter((r) => r.email.toLowerCase() === user.email.toLowerCase())
    .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));

  const handleCancel = (regId) => {
    const res = cancelRegistration(regId);
    setBanner(res);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            My Registrations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View your event passes, QR tickets, waitlist positions, and registration history.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:brightness-110 self-start transition-all"
        >
          <Compass className="h-4 w-4" />
          Browse More Events
        </Link>
      </div>

      {banner && (
        <div
          className={`mb-6 rounded-xl border p-4 text-sm font-medium flex items-center gap-2.5 ${
            banner.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{banner.message}</span>
        </div>
      )}

      {myRegs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-900">
            No registrations yet
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Explore upcoming events and grab your first ticket in one click.
          </p>
          <Link
            to="/events"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {myRegs.map((reg) => {
            const event = events.find((e) => e.id === reg.eventId);
            const waitlistPos =
              reg.status === 'Waitlisted' && event
                ? getWaitlistPosition(reg.id, event.id, registrations)
                : null;
            const canCancel =
              reg.status === 'Confirmed' || reg.status === 'Waitlisted';

            return (
              <div
                key={reg.id}
                className="flex flex-col md:flex-row items-stretch justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
              >
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge label={reg.status} />
                    {waitlistPos && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        Waitlist Position #{waitlistPos}
                      </span>
                    )}
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      Ticket: {reg.ticketId}
                    </span>
                  </div>

                  {event ? (
                    <>
                      <Link
                        to={`/events/${event.id}`}
                        className="block text-lg font-bold text-slate-900 hover:text-indigo-600 transition-colors"
                      >
                        {event.title}
                      </Link>
                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-indigo-500" />
                          {formatDate(event.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-indigo-500" />
                          {formatTime(event.startTime)} –{' '}
                          {formatTime(event.endTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-indigo-500" />
                          {event.venue}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-base font-semibold text-slate-700">
                      Event Unavailable
                    </p>
                  )}

                  <p className="text-xs text-slate-400">
                    Registered on {formatDateTime(reg.registeredAt)}
                  </p>

                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    {event && reg.status !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => downloadIcsFile(event)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Add to Calendar (.ics)
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancel(reg.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Registration
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-4 min-w-[148px]">
                  <div
                    className={`rounded-lg bg-white p-2 border border-slate-200 ${
                      reg.status === 'Cancelled' ? 'opacity-40 grayscale' : ''
                    }`}
                  >
                    <QRCodeSVG
                      value={JSON.stringify({
                        ticketId: reg.ticketId,
                        eventId: reg.eventId,
                        email: reg.email,
                        ...(reg.qrSig ? { sig: reg.qrSig } : {}),
                      })}
                      size={96}
                    />
                  </div>
                  <span className="mt-2 font-mono text-xs font-bold text-slate-700">
                    {reg.ticketId}
                  </span>
                  {reg.status !== 'Cancelled' && (
                    <span className="mt-1 text-[10px] font-semibold text-amber-700 text-center">
                      Screenshot pass for check-in
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
