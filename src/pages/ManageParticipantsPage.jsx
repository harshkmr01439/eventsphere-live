import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Download, Search, Share2, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  exportToCsv,
  formatDate,
  formatDateTime,
  getEventStats,
} from '../utils/helpers';
import StatusBadge from '../components/StatusBadge';

export default function ManageParticipantsPage() {
  const { id } = useParams();
  const { events, registrations } = useApp();
  const [search, setSearch] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/register/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Ignore clipboard fallback
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const event = events.find((e) => e.id === id);

  const eventRegs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return registrations
      .filter((r) => r.eventId === id)
      .filter((r) => {
        if (!query) return true;
        return (
          r.name.toLowerCase().includes(query) ||
          r.email.toLowerCase().includes(query) ||
          r.ticketId.toLowerCase().includes(query) ||
          r.status.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
  }, [registrations, id, search]);

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Event not found</h2>
        <Link
          to="/organiser"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const stats = getEventStats(event, registrations);

  const handleExportCsv = () => {
    const headers = [
      'Ticket ID',
      'Name',
      'Email',
      'Status',
      'Registration Time',
    ];
    const rows = eventRegs.map((r) => [
      r.ticketId,
      r.name,
      r.email,
      r.status,
      formatDateTime(r.registeredAt),
    ]);
    const safeSlug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    exportToCsv(`${safeSlug}-participants.csv`, headers, rows);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/organiser"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <StatusBadge label={event.category} />
            <span className="text-xs text-slate-500">
              {formatDate(event.date)}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {stats.confirmedCount} confirmed • {stats.checkedInCount} checked-in •{' '}
            {stats.waitlistedCount} waitlisted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold shadow-sm transition-all ${
              copiedLink
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4" />
                Class Link Copied!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Share Class Link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={eventRegs.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:brightness-110 disabled:opacity-50 transition-all"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 p-4 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or ticket ID..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <span className="text-xs font-medium text-slate-500">
            Showing {eventRegs.length} registrant{eventRegs.length === 1 ? '' : 's'}
          </span>
        </div>

        {eventRegs.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="mx-auto h-9 w-9 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-600">
              No matching participants found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Ticket ID</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Registration Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {eventRegs.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {reg.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{reg.email}</td>
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                      {reg.ticketId}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge label={reg.status} />
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(reg.registeredAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
