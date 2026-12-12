const STATUS_STYLES = {
  Confirmed:
    'bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 ring-1 ring-emerald-500/30',
  'Checked-in':
    'bg-gradient-to-r from-indigo-500/15 to-violet-500/15 text-indigo-700 ring-1 ring-indigo-500/30',
  Waitlisted:
    'bg-gradient-to-r from-amber-500/15 to-orange-500/15 text-amber-700 ring-1 ring-amber-500/30',
  Cancelled:
    'bg-gradient-to-r from-rose-500/15 to-pink-500/15 text-rose-700 ring-1 ring-rose-500/30',
  Published:
    'bg-gradient-to-r from-emerald-500/15 to-cyan-500/15 text-emerald-700 ring-1 ring-emerald-500/30',
  Draft: 'bg-slate-100 text-slate-600 ring-1 ring-slate-400/30',
  Tech: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-indigo-500/20',
  Cultural:
    'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-sm shadow-purple-500/20',
  Sports:
    'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm shadow-orange-500/20',
  Workshop:
    'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-500/20',
};

const DOT_COLORS = {
  Confirmed: 'bg-emerald-500',
  'Checked-in': 'bg-indigo-500',
  Waitlisted: 'bg-amber-500',
  Cancelled: 'bg-rose-500',
  Published: 'bg-emerald-500',
  Draft: 'bg-slate-400',
};

export default function StatusBadge({ label, className = '' }) {
  const style =
    STATUS_STYLES[label] || 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
  const dotColor = DOT_COLORS[label];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style} ${className}`}
    >
      {dotColor && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {label}
    </span>
  );
}
