import { useMemo, useState } from 'react';
import { Search, CalendarX2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../utils/seedData';
import { isEventPast } from '../utils/helpers';
import EventCard from '../components/EventCard';

export default function ExploreEventsPage() {
  const { events } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [timeFilter, setTimeFilter] = useState('upcoming');

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events
      .filter((evt) => evt.status === 'Published')
      .filter((evt) => {
        const past = isEventPast(evt);
        return timeFilter === 'past' ? past : !past;
      })
      .filter((evt) => (category === 'All' ? true : evt.category === category))
      .filter((evt) => {
        if (!query) return true;
        return (
          evt.title.toLowerCase().includes(query) ||
          evt.venue.toLowerCase().includes(query) ||
          evt.description.toLowerCase().includes(query)
        );
      })
      .sort((a, b) =>
        timeFilter === 'upcoming'
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date)
      );
  }, [events, search, category, timeFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 p-6 sm:p-8 text-white shadow-xl shadow-indigo-500/20 mb-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/4 h-48 w-48 rounded-full bg-fuchsia-400/25 blur-2xl" />

        <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Explore Events
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              Discover tech summits, hands-on workshops, cultural fests, and sports meets.
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-white/15 backdrop-blur-md p-1 self-start border border-white/20">
            <button
              type="button"
              onClick={() => setTimeFilter('upcoming')}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${
                timeFilter === 'upcoming'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setTimeFilter('past')}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${
                timeFilter === 'past'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Past
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, venue, or topic..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                category === cat
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CalendarX2 className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-900">
            No {timeFilter} events found
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Try adjusting your search query or category filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
