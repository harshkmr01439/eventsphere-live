import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Calendar,
  CalendarHeart,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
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

export default function DirectRegisterPage() {
  const { id } = useParams();
  const { user, events, registrations, login, registerForEvent } = useApp();

  const event = events.find((e) => e.id === id);

  const [name, setName] = useState(
    user?.role === 'Participant' ? user.name : ''
  );
  const [email, setEmail] = useState(
    user?.role === 'Participant' ? user.email : ''
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [clashWarning, setClashWarning] = useState(null);
  const [issuedTicketId, setIssuedTicketId] = useState(null);

  const activeTicket = useMemo(() => {
    if (issuedTicketId) {
      return registrations.find((r) => r.id === issuedTicketId) || null;
    }
    if (user?.role === 'Participant') {
      return (
        registrations.find(
          (r) =>
            r.eventId === id &&
            r.email.toLowerCase() === user.email.toLowerCase() &&
            r.status !== 'Cancelled'
        ) || null
      );
    }
    return null;
  }, [issuedTicketId, registrations, user, id]);

  if (!event) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This invitation link is invalid or the event has been removed.
          </p>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to EventSphere
          </Link>
        </div>
      </div>
    );
  }

  if (event.status !== 'Published') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Registration Not Open
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            This event is currently in draft mode and is not accepting registrations yet.
          </p>
        </div>
      </div>
    );
  }

  const stats = getEventStats(event, registrations);
  const past = isEventPast(event);
  const waitlistPos =
    activeTicket?.status === 'Waitlisted'
      ? getWaitlistPosition(activeTicket.id, event.id, registrations)
      : null;

  const findClashesForEmail = (targetEmail) => {
    const clean = targetEmail.trim().toLowerCase();
    const activeRegs = registrations.filter(
      (r) => r.email.toLowerCase() === clean && r.status !== 'Cancelled'
    );
    const conflicts = [];
    for (const reg of activeRegs) {
      const other = events.find((e) => e.id === reg.eventId);
      if (other && eventsOverlap(event, other)) {
        conflicts.push(other);
      }
    }
    return conflicts;
  };

  const executeRegistration = async (targetName, targetEmail) => {
    setSubmitting(true);
    setError('');
    setClashWarning(null);

    if (!user) {
      await login({
        name: targetName.trim(),
        email: targetEmail.trim().toLowerCase(),
        role: 'Participant',
      });
    }

    const res = registerForEvent(event.id, {
      name: targetName.trim(),
      email: targetEmail.trim().toLowerCase(),
    });
    setSubmitting(false);

    if (!res.ok) {
      if (res.existingRegistration) {
        setIssuedTicketId(res.existingRegistration.id);
      } else {
        setError(res.message);
      }
      return;
    }

    setIssuedTicketId(res.registration.id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetName =
      user?.role === 'Participant' ? user.name : name.trim();
    const targetEmail =
      user?.role === 'Participant' ? user.email : email.trim().toLowerCase();

    if (!targetName) {
      setError('Please enter your full name.');
      return;
    }
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const existing = registrations.find(
      (r) =>
        r.eventId === event.id &&
        r.email.toLowerCase() === targetEmail &&
        r.status !== 'Cancelled'
    );
    if (existing) {
      setIssuedTicketId(existing.id);
      return;
    }

    const conflicts = findClashesForEmail(targetEmail);
    if (conflicts.length > 0) {
      setClashWarning({ conflicts, targetName, targetEmail });
      return;
    }

    await executeRegistration(targetName, targetEmail);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 py-8 px-4">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Top Branding Bar */}
        <div className="flex items-center justify-between text-white">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-lg">
              <CalendarHeart className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              Event<span className="text-indigo-300">Sphere</span>
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-indigo-100">
            <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" />
            Class Event Invite
          </span>
        </div>

        {/* Event Banner Card */}
        <div className="overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl">
          <div className="relative h-52 w-full bg-slate-100">
            <img
              src={
                event.imageUrl ||
                'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80'
              }
              alt={event.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5">
              <StatusBadge label={event.category} className="mb-2" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {event.title}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Key Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-xs sm:text-sm">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Calendar className="h-4 w-4 text-indigo-600 shrink-0" />
                <span className="font-semibold">{formatDate(event.date)}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Clock className="h-4 w-4 text-indigo-600 shrink-0" />
                <span className="font-semibold">
                  {formatTime(event.startTime)} – {formatTime(event.endTime)}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                <span className="font-semibold">{event.venue}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Users className="h-4 w-4 text-indigo-600 shrink-0" />
                <span className="font-semibold">
                  {past
                    ? 'Event ended'
                    : stats.isFull
                    ? `Full (${stats.waitlistedCount} waitlisted)`
                    : `${stats.seatsLeft} of ${event.capacity} seats left`}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {event.description}
            </p>

            {/* Ticket Pass View (once registered) */}
            {activeTicket ? (
              <div className="overflow-hidden rounded-3xl border-2 border-indigo-500/30 bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 shadow-xl">
                <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ticket className="h-5 w-5" />
                    <span className="text-sm font-extrabold uppercase tracking-wider">
                      Official Ticket Pass
                    </span>
                  </div>
                  <StatusBadge
                    label={activeTicket.status}
                    className="bg-white/95"
                  />
                </div>

                <div className="p-6 space-y-5">
                  {/* Prominent Screenshot Instruction */}
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm">
                    <Camera className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-extrabold">
                        Take a screenshot of this Ticket Pass!
                      </p>
                      <p className="text-xs text-amber-800 mt-0.5">
                        Save a screenshot of your QR code & Ticket ID now and show it at the venue for instant check-in.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center sm:text-left">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Attendee
                      </p>
                      <p className="text-lg font-extrabold text-slate-900">
                        {activeTicket.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {activeTicket.email}
                      </p>

                      <div className="pt-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Ticket ID
                        </p>
                        <p className="font-mono text-xl font-extrabold text-indigo-700">
                          {activeTicket.ticketId}
                        </p>
                      </div>

                      {waitlistPos && (
                        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                          Waitlist Position #{waitlistPos}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <QRCodeSVG
                        value={JSON.stringify({
                          ticketId: activeTicket.ticketId,
                          eventId: event.id,
                          email: activeTicket.email,
                          ...(activeTicket.qrSig
                            ? { sig: activeTicket.qrSig }
                            : {}),
                        })}
                        size={140}
                      />
                      <span className="mt-2 font-mono text-xs font-bold text-slate-600">
                        {activeTicket.ticketId}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Saved to your registrations
                    </span>
                    {user?.role === 'Participant' && (
                      <Link
                        to="/my-registrations"
                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        Open My Registrations →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : past ? (
              <div className="rounded-2xl bg-slate-100 p-4 text-center text-sm font-semibold text-slate-500">
                Registration is closed because this event has already ended.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 border-t border-slate-200 pt-5">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Register Directly for This Event
                </h2>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                {user?.role === 'Participant' ? (
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 flex items-center gap-3">
                    <User className="h-5 w-5 text-indigo-600 shrink-0" />
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">
                        Registering as {user.name}
                      </p>
                      <p className="text-slate-600">{user.email}</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Riya Sharma"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. riya@college.edu"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>
                )}

                {clashWarning && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-bold text-amber-900">
                          Schedule Clash Detected
                        </h4>
                        <p className="text-xs text-amber-800 mt-1">
                          Overlaps with:{' '}
                          {clashWarning.conflicts.map((c) => c.title).join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          executeRegistration(
                            clashWarning.targetName,
                            clashWarning.targetEmail
                          )
                        }
                        className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
                      >
                        Confirm Anyway
                      </button>
                      <button
                        type="button"
                        onClick={() => setClashWarning(null)}
                        className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:brightness-110 disabled:opacity-60 ${
                    stats.isFull
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25'
                      : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 shadow-indigo-500/30'
                  }`}
                >
                  {submitting
                    ? 'Generating Ticket Pass...'
                    : stats.isFull
                    ? 'Join Waitlist & Get Pass'
                    : 'Get My Ticket Pass'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
