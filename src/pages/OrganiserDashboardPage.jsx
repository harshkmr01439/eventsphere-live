import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  CalendarDays,
  Users,
  UserCheck,
  Clock,
  PlusCircle,
  Pencil,
  Trash2,
  ClipboardList,
  QrCode,
  Search,
  Download,
  CheckCircle2,
  ArrowUpRight,
  Sparkles,
  ShieldAlert,
  Share2,
  Check,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  exportToCsv,
  formatDate,
  formatDateTime,
  formatTime,
  getEventStats,
  getWaitlistPosition,
} from '../utils/helpers';
import StatusBadge from '../components/StatusBadge';

export default function OrganiserDashboardPage() {
  const { events, registrations, deleteEvent, checkInByTicketId, resetDemoData } =
    useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const [activeView, setActiveView] = useState('events');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [quickToast, setQuickToast] = useState(null);
  const [securityLogs, setSecurityLogs] = useState([]);
  const [copiedEventId, setCopiedEventId] = useState(null);

  const handleCopyShareLink = async (evt) => {
    const shareUrl = `${window.location.origin}/register/${evt.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback if clipboard API blocked
    }
    setCopiedEventId(evt.id);
    setQuickToast({
      ok: true,
      message: `Direct class registration link copied: ${shareUrl}`,
    });
    setTimeout(() => setCopiedEventId(null), 2500);
    setTimeout(() => setQuickToast(null), 5000);
  };

  useEffect(() => {
    if (activeView !== 'security') return;
    fetch('/api/security/logs', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.logs)) {
          setSecurityLogs(d.logs);
        }
      })
      .catch(() => {});
  }, [activeView]);

  const metrics = useMemo(() => {
    const activeRegs = registrations.filter((r) => r.status !== 'Cancelled');
    const checkIns = registrations.filter((r) => r.status === 'Checked-in').length;
    const waitlisted = registrations.filter((r) => r.status === 'Waitlisted').length;

    return {
      totalEvents: events.length,
      totalRegistrations: activeRegs.length,
      checkIns,
      waitlisted,
    };
  }, [events, registrations]);

  const chartData = useMemo(() => {
    return events.map((evt) => {
      const stats = getEventStats(evt, registrations);
      return {
        name:
          evt.title.length > 16 ? `${evt.title.slice(0, 16)}…` : evt.title,
        Confirmed: stats.confirmedCount,
        Waitlisted: stats.waitlistedCount,
      };
    });
  }, [events, registrations]);

  const filteredRegistrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = registrations;

    if (activeView === 'registrations') {
      list = list.filter((r) => r.status !== 'Cancelled');
    } else if (activeView === 'checkins') {
      list = list.filter((r) => r.status === 'Checked-in');
    } else if (activeView === 'waitlisted') {
      list = list.filter((r) => r.status === 'Waitlisted');
    }

    if (q) {
      list = list.filter((r) => {
        const evt = events.find((e) => e.id === r.eventId);
        return (
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.ticketId.toLowerCase().includes(q) ||
          (evt?.title || '').toLowerCase().includes(q)
        );
      });
    }

    return [...list].sort(
      (a, b) => new Date(b.registeredAt) - new Date(a.registeredAt)
    );
  }, [registrations, events, activeView, search]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    );
  }, [events, search]);

  const statCards = [
    {
      id: 'events',
      label: 'Total Events',
      value: metrics.totalEvents,
      icon: CalendarDays,
      gradient: 'from-indigo-500 to-violet-600',
      ring: 'ring-indigo-500 border-indigo-400 bg-gradient-to-br from-indigo-50/90 to-white',
      shadow: 'shadow-indigo-500/20',
      hint: 'View all events',
    },
    {
      id: 'registrations',
      label: 'Total Registrations',
      value: metrics.totalRegistrations,
      icon: Users,
      gradient: 'from-emerald-500 to-teal-600',
      ring: 'ring-emerald-500 border-emerald-400 bg-gradient-to-br from-emerald-50/90 to-white',
      shadow: 'shadow-emerald-500/20',
      hint: 'Inspect all registrants',
    },
    {
      id: 'checkins',
      label: 'Check-ins',
      value: metrics.checkIns,
      icon: UserCheck,
      gradient: 'from-sky-500 to-blue-600',
      ring: 'ring-sky-500 border-sky-400 bg-gradient-to-br from-sky-50/90 to-white',
      shadow: 'shadow-sky-500/20',
      hint: 'View checked-in attendees',
    },
    {
      id: 'waitlisted',
      label: 'Waitlisted',
      value: metrics.waitlisted,
      icon: Clock,
      gradient: 'from-amber-500 to-orange-600',
      ring: 'ring-amber-500 border-amber-400 bg-gradient-to-br from-amber-50/90 to-white',
      shadow: 'shadow-amber-500/20',
      hint: 'Watch waitlist queue',
    },
  ];

  const handleSelectView = (viewId) => {
    setActiveView(viewId);
    setSearch('');
  };

  const handleQuickCheckIn = async (ticketId) => {
    const res = await checkInByTicketId(ticketId);
    setQuickToast(res);
    setTimeout(() => setQuickToast(null), 4000);
  };

  const handleExportCurrentView = () => {
    const headers = [
      'Ticket ID',
      'Name',
      'Email',
      'Event',
      'Status',
      'Registration Time',
    ];
    const rows = filteredRegistrations.map((r) => {
      const evt = events.find((e) => e.id === r.eventId);
      return [
        r.ticketId,
        r.name,
        r.email,
        evt?.title || 'Unknown Event',
        r.status,
        formatDateTime(r.registeredAt),
      ];
    });
    exportToCsv(`eventsphere-${activeView}.csv`, headers, rows);
  };

  const activeTitleMap = {
    events: `All Events (${filteredEvents.length})`,
    registrations: `Active Registrations (${filteredRegistrations.length})`,
    checkins: `Checked-in Attendees (${filteredRegistrations.length})`,
    waitlisted: `Waitlist Queue (${filteredRegistrations.length})`,
    security: `Security Audit Log (${securityLogs.length})`,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-6 sm:p-8 text-white shadow-xl shadow-indigo-500/20">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-cyan-300/20 blur-2xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white/95 mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Organiser Command Center
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Organiser Dashboard
            </h1>
            <p className="mt-1 text-sm text-indigo-100 max-w-xl">
              Click any metric card below to inspect live registrations, check-ins, waitlist queues, or manage events.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                onMouseLeave={() => setConfirmReset(false)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-amber-600 transition-all"
              >
                <RotateCcw className="h-4 w-4" />
                Confirm Reset?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition-all"
                title="Reload initial 8 seeded events & sample registrations"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data
              </button>
            )}
            <Link
              to="/organiser/check-in"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition-all"
            >
              <QrCode className="h-4 w-4" />
              Check-In Desk
            </Link>
            <Link
              to="/organiser/events/new"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-lg hover:bg-indigo-50 transition-all"
            >
              <PlusCircle className="h-4 w-4" />
              Create Event
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const isActive = activeView === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleSelectView(card.id)}
              className={`group text-left rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                isActive
                  ? `ring-2 ${card.ring} shadow-lg ${card.shadow}`
                  : 'border-slate-200/80 bg-white/90 shadow-sm hover:shadow-md hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${card.gradient} text-white shadow-md ${card.shadow} transition-transform group-hover:scale-105`}
                >
                  <Icon className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-semibold">
                <span className={isActive ? 'text-indigo-700' : 'text-slate-400 group-hover:text-slate-700'}>
                  {isActive ? 'Viewing details below' : card.hint}
                </span>
                <ArrowUpRight
                  className={`h-4 w-4 transition-transform ${
                    isActive
                      ? 'text-indigo-600 translate-x-0.5 -translate-y-0.5'
                      : 'text-slate-400 group-hover:text-slate-700'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {quickToast && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center gap-2.5 shadow-sm ${
            quickToast.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{quickToast.message}</span>
        </div>
      )}

      {/* Interactive Drill-Down Panel */}
      <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200/80 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 mr-2">
              {activeTitleMap[activeView]}
            </h2>
            <div className="inline-flex flex-wrap rounded-xl bg-slate-200/60 p-1 text-xs font-semibold">
              {[
                { id: 'events', label: 'Events' },
                { id: 'registrations', label: 'Registrations' },
                { id: 'checkins', label: 'Check-ins' },
                { id: 'waitlisted', label: 'Waitlist' },
                { id: 'security', label: 'Security Log' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectView(tab.id)}
                  className={`rounded-lg px-3 py-1 transition-all ${
                    activeView === tab.id
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeView === 'events'
                    ? 'Search events...'
                    : 'Search name, email, ticket...'
                }
                className="w-56 sm:w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {activeView !== 'events' &&
              activeView !== 'security' &&
              filteredRegistrations.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCurrentView}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              )}
          </div>
        </div>

        {activeView === 'security' ? (
          securityLogs.length === 0 ? (
            <div className="py-14 text-center">
              <ShieldAlert className="mx-auto h-10 w-10 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                No security events recorded in this session yet
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {securityLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4 hover:bg-slate-50/70"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${
                        log.severity === 'danger'
                          ? 'bg-rose-500'
                          : log.severity === 'warning'
                          ? 'bg-amber-500'
                          : log.severity === 'success'
                          ? 'bg-emerald-500'
                          : 'bg-indigo-500'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {log.event}
                      </p>
                      <p className="text-xs text-slate-600">{log.detail}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : activeView === 'events' ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Event</th>
                  <th className="px-6 py-3.5">Date & Time</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Registrations</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredEvents.map((evt) => {
                  const stats = getEventStats(evt, registrations);
                  return (
                    <tr key={evt.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">
                          {evt.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                          <StatusBadge label={evt.category} />
                          <span>{evt.venue}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-600">
                        <div className="font-semibold text-slate-800">
                          {formatDate(evt.date)}
                        </div>
                        <div>
                          {formatTime(evt.startTime)} – {formatTime(evt.endTime)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge label={evt.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs">
                        <div className="font-bold text-slate-900">
                          {stats.confirmedCount} / {evt.capacity} confirmed
                        </div>
                        {stats.waitlistedCount > 0 && (
                          <div className="text-amber-600 font-semibold">
                            +{stats.waitlistedCount} waitlisted
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyShareLink(evt)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              copiedEventId === evt.id
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                : 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
                            }`}
                            title="Copy direct registration link to share in class"
                          >
                            {copiedEventId === evt.id ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Share2 className="h-3.5 w-3.5" />
                                Share Link
                              </>
                            )}
                          </button>
                          <Link
                            to={`/organiser/events/${evt.id}/participants`}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                          >
                            <ClipboardList className="h-3.5 w-3.5" />
                            Participants
                          </Link>
                          <Link
                            to={`/organiser/events/${evt.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                          {confirmDeleteId === evt.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                deleteEvent(evt.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(evt.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                              title="Delete Event"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              No records found for this view
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Try clearing your search or switching metric tabs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Attendee</th>
                  <th className="px-6 py-3.5">Event</th>
                  <th className="px-6 py-3.5">Ticket ID</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredRegistrations.map((reg) => {
                  const evt = events.find((e) => e.id === reg.eventId);
                  const waitlistPos =
                    reg.status === 'Waitlisted' && evt
                      ? getWaitlistPosition(reg.id, evt.id, registrations)
                      : null;

                  return (
                    <tr key={reg.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">{reg.name}</div>
                        <div className="text-xs text-slate-500">{reg.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {evt ? (
                          <Link
                            to={`/organiser/events/${evt.id}/participants`}
                            className="font-semibold text-indigo-700 hover:underline"
                          >
                            {evt.title}
                          </Link>
                        ) : (
                          <span className="text-slate-400">Unknown Event</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700">
                        {reg.ticketId}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <StatusBadge label={reg.status} />
                          {waitlistPos && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                              #{waitlistPos}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {reg.status === 'Checked-in' && reg.checkedInAt
                          ? `Checked in ${formatDateTime(reg.checkedInAt)}`
                          : formatDateTime(reg.registeredAt)}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {reg.status === 'Confirmed' ? (
                          <button
                            type="button"
                            onClick={() => handleQuickCheckIn(reg.ticketId)}
                            className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Check In
                          </button>
                        ) : evt ? (
                          <Link
                            to={`/organiser/events/${evt.id}/participants`}
                            className="text-xs font-semibold text-slate-500 hover:text-indigo-600"
                          >
                            View Event →
                          </Link>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Analytics Bar Chart */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Registrations per Event
            </h2>
            <p className="text-xs text-slate-500">
              Confirmed vs. waitlisted breakdown across all events
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 16 }}
            >
              <defs>
                <linearGradient id="confirmedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
                <linearGradient id="waitlistGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={50}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Bar
                dataKey="Confirmed"
                fill="url(#confirmedGrad)"
                radius={[8, 8, 0, 0]}
                barSize={28}
              />
              <Bar
                dataKey="Waitlisted"
                fill="url(#waitlistGrad)"
                radius={[8, 8, 0, 0]}
                barSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
