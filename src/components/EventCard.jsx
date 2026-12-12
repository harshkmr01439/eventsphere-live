import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatDate,
  formatTime,
  getEventStats,
  isEventPast,
} from '../utils/helpers';
import StatusBadge from './StatusBadge';

export default function EventCard({ event }) {
  const { registrations, user } = useApp();
  const stats = getEventStats(event, registrations);
  const past = isEventPast(event);

  const userReg = user
    ? registrations.find(
        (r) =>
          r.eventId === event.id &&
          r.email.toLowerCase() === user.email.toLowerCase() &&
          r.status !== 'Cancelled'
      )
    : null;

  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-300/80 hover:shadow-xl hover:shadow-indigo-500/10"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        <img
          src={
            event.imageUrl ||
            'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80'
          }
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <StatusBadge label={event.category} className="shadow-sm backdrop-blur-sm" />
        </div>
        {userReg && (
          <div className="absolute top-3 right-3">
            <StatusBadge label={userReg.status} className="shadow-sm backdrop-blur-sm" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
          {event.title}
        </h3>

        <div className="mt-3 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>{formatDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>
              {formatTime(event.startTime)} – {formatTime(event.endTime)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className="line-clamp-1">{event.venue}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 font-medium">
            <Users className="h-4 w-4 text-slate-400" />
            {past ? (
              <span className="text-slate-500">Event ended</span>
            ) : stats.isFull ? (
              <span className="text-amber-600 font-semibold">
                Full • {stats.waitlistedCount} waitlisted
              </span>
            ) : (
              <span className="text-emerald-600 font-semibold">
                {stats.seatsLeft} {stats.seatsLeft === 1 ? 'seat' : 'seats'} left
              </span>
            )}
          </div>
          <span className="font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
            View details →
          </span>
        </div>
      </div>
    </Link>
  );
}
