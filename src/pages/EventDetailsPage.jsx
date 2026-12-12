import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  eventsOverlap,
  formatDate,
  formatTime,
  getEventStats,
  getWaitlistPosition,
  isEventPast,
} from '../utils/helpers';
import StatusBadge from '../components/StatusBadge';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { events, registrations, user, registerForEvent } = useApp();

  const [clashWarning, setClashWarning] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const event = events.find((e) => e.id === id);

  const userActiveRegs = useMemo(() => {
    if (!user) return [];
    return registrations.filter(
      (r) =>
        r.email.toLowerCase() === user.email.toLowerCase() &&
        r.status !== 'Cancelled'
    );
  }, [registrations, user]);

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Event not found</h2>
        <p className="text-sm text-slate-500 mt-1">
          This event may have been removed or is unavailable.
        </p>
        <Link
          to="/events"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Events
        </Link>
      </div>
    );
  }

  const stats = getEventStats(event, registrations);
  const past = isEventPast(event);

  const existingReg = userActiveRegs.find((r) => r.eventId === event.id);
  const waitlistPos =
    existingReg?.status === 'Waitlisted'
      ? getWaitlistPosition(existingReg.id, event.id, registrations)
      : null;

  const findClashingEvents = () => {
    const conflicts = [];
    for (const reg of userActiveRegs) {
      const otherEvent = events.find((e) => e.id === reg.eventId);
      if (otherEvent && eventsOverlap(event, otherEvent)) {
        conflicts.push(otherEvent);
      }
    }
    return conflicts;
  };

  const handleRegisterClick = () => {
    setFeedback(null);
    const conflicts = findClashingEvents();
    if (conflicts.length > 0) {
      setClashWarning(conflicts);
      return;
    }
    executeRegistration();
  };

  const executeRegistration = () => {
    setClashWarning(null);
    const result = registerForEvent(event.id);
    setFeedback(result);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-60 sm:h-80 w-full bg-slate-100">
          <img
            src={
              event.imageUrl ||
              'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80'
            }
            alt={event.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <StatusBadge label={event.category} />
                {past && (
                  <span className="rounded-full bg-slate-800/80 px-2.5 py-0.5 text-xs font-medium text-white">
                    Past Event
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                {event.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-6 sm:p-8">
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                About this event
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                Event Schedule
              </h2>
              <div className="space-y-3">
                {(event.schedule || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 shrink-0">
                      {item.time}
                    </span>
                    <span className="text-sm font-medium text-slate-800">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Date</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDate(event.date)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Time</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatTime(event.startTime)} – {formatTime(event.endTime)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Venue</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {event.venue}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Organiser</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {event.organiserName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Availability</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {stats.isFull
                      ? `Full (${stats.waitlistedCount} on waitlist)`
                      : `${stats.seatsLeft} of ${event.capacity} seats left`}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                {existingReg ? (
                  <div className="rounded-xl bg-white border border-slate-200 p-4 text-center space-y-3">
                    <div className="flex items-center justify-center gap-2">
                      <StatusBadge label={existingReg.status} />
                      {waitlistPos && (
                        <span className="text-xs font-semibold text-amber-700">
                          Position #{waitlistPos}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-center">
                      <div className="rounded-lg border border-slate-100 bg-white p-2">
                        <QRCodeSVG
                          value={JSON.stringify({
                            ticketId: existingReg.ticketId,
                            eventId: event.id,
                            email: existingReg.email,
                            ...(existingReg.qrSig ? { sig: existingReg.qrSig } : {}),
                          })}
                          size={104}
                        />
                      </div>
                    </div>
                    <p className="text-xs font-mono font-semibold text-slate-700">
                      {existingReg.ticketId}
                    </p>
                    <p className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                      📸 Take a screenshot of this ticket pass for event check-in!
                    </p>
                    <Link
                      to="/my-registrations"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      View in My Registrations
                    </Link>
                  </div>
                ) : past ? (
                  <button
                    type="button"
                    disabled
                    className="w-full rounded-xl bg-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 cursor-not-allowed"
                  >
                    Registration Closed (Past Event)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRegisterClick}
                    className={`w-full rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition-all hover:brightness-110 ${
                      stats.isFull
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25'
                        : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 shadow-indigo-500/25'
                    }`}
                  >
                    {stats.isFull ? 'Join Waitlist' : 'Register Now (One-Click)'}
                  </button>
                )}
              </div>
            </div>

            {clashWarning && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-amber-900">
                      Schedule Clash Detected
                    </h4>
                    <p className="text-xs text-amber-800 mt-1">
                      This event overlaps with your existing registration:
                    </p>
                    <ul className="mt-1.5 list-disc list-inside text-xs font-medium text-amber-900">
                      {clashWarning.map((c) => (
                        <li key={c.id}>
                          {c.title} ({formatTime(c.startTime)} –{' '}
                          {formatTime(c.endTime)})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={executeRegistration}
                    className="flex-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Confirm Anyway
                  </button>
                  <button
                    type="button"
                    onClick={() => setClashWarning(null)}
                    className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl border p-3.5 text-xs font-medium flex items-start gap-2 ${
                  feedback.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{feedback.message}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
