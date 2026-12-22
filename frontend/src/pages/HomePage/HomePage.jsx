import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, ArrowUpRight } from 'lucide-react';
import Navbar from '../../components/common/Navbar/Navbar';
import EventCard from '../../components/common/EventCard/EventCard';
import EventFilters from '../../components/events/EventFilters/EventFilters';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState/EmptyState';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import './HomePage.css';

export default function HomePage() {
  const { user, getDashboardPath } = useAuth();
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    date: '',
    location: '',
  });

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch(() => {});
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category !== 'all') params.category = filters.category;
      if (filters.date) params.date = filters.date;
      if (filters.location.trim()) params.location = filters.location.trim();

      const { data } = await api.get('/events', { params });
      setEvents(data.events);
    } catch (err) {
      setError(err.userMessage || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetFilters = () => {
    setFilters({ search: '', category: 'all', date: '', location: '' });
  };

  const tickerItems = [
    'LIVE BOOKINGS OPEN',
    'INSTANT TICKET ID PASS',
    'TECHNOLOGY SUMMITS',
    'QAWALI & ACOUSTIC NIGHTS',
    'CHAMPIONSHIP ARENAS',
    'FOOD PROMENADES',
    'REAL-TIME CAPACITY CONTROL',
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Asymmetric Split Editorial Hero */}
      <section className="editorial-hero">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Typographic Masthead */}
          <div className="lg:col-span-7 px-4 sm:px-6 lg:px-8 py-14 sm:py-20 flex flex-col justify-between gap-10">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <span className="h-[2px] w-10 bg-[#D9381E]" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#D9381E]">
                  Curated Event Registry · Edition 2027
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-6xl xl:text-[4.25rem] font-bold leading-[1.02] tracking-[-0.03em] text-[#FAF9F6]">
                Extraordinary gatherings,{' '}
                <span className="italic font-normal text-[#D9381E]">precision</span> booked.
              </h1>

              <p className="mt-5 text-sm sm:text-base text-[#FAF9F6]/70 max-w-lg leading-relaxed">
                From AI summits and Sufi nights to inter-university championships — reserve your seat, receive your Ticket ID, and walk straight through check-in.
              </p>
            </div>

            {/* Box-Office Quick Search */}
            <div className="flex flex-col sm:flex-row gap-3 max-w-xl">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#D9381E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange({ search: e.target.value })}
                  placeholder="Find an event, speaker, or venue..."
                  className="w-full pl-10 pr-4 py-3.5 bg-[#FAF9F6] text-[#141311] placeholder-[#78736A] text-sm font-medium border border-[#FAF9F6] focus:outline-none focus:border-[#D9381E]"
                />
              </div>
              {user ? (
                <Link
                  to={getDashboardPath()}
                  className="ev-btn-accent px-5 py-3.5 inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  Open Console
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="ev-btn-accent px-5 py-3.5 inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  Reserve Pass
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Right Editorial Photography Panel */}
          <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-[460px] border-t lg:border-t-0 lg:border-l border-[#FAF9F6]/15 overflow-hidden">
            <div
              className="editorial-hero-photo absolute inset-0"
              style={{ backgroundImage: "url('/images/event-music.jpg')" }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141311] via-[#141311]/20 to-transparent" />
            <div className="hidden lg:flex absolute top-6 right-4 items-center gap-2">
              <span className="editorial-vertical-tag">Live Box Office · Group 08</span>
            </div>
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 border-t border-[#FAF9F6]/30 pt-3">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#D9381E] font-bold">
                  Published Now
                </p>
                <p className="font-display text-2xl font-bold text-[#FAF9F6] tabular-nums">
                  {events.length} Events
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#FAF9F6]/60">
                  Categories
                </p>
                <p className="font-display text-2xl font-bold text-[#FAF9F6] tabular-nums">
                  {categories.length} Curated
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Kinetic Ticker Tape */}
        <div className="editorial-ticker" aria-hidden="true">
          <div className="editorial-ticker-track font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-10">
                <span>{item}</span>
                <span>◆</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Main Exhibition Index */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Numbered Category Index Bar */}
        <div className="category-index-strip flex items-center gap-1 overflow-x-auto">
          <button
            onClick={() => handleFilterChange({ category: 'all' })}
            className={`category-index-tab ${filters.category === 'all' ? 'category-index-tab--active' : ''}`}
          >
            <span className="text-[#D9381E] mr-1.5">00</span>
            All ({events.length})
          </button>
          {categories.map((cat, idx) => {
            const active = String(filters.category) === String(cat.id);
            return (
              <button
                key={cat.id}
                onClick={() => handleFilterChange({ category: String(cat.id) })}
                className={`category-index-tab ${active ? 'category-index-tab--active' : ''}`}
              >
                <span className={`mr-1.5 ${active ? 'text-[#D9381E]' : 'text-[#78736A]'}`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {cat.name}
                <span className="ml-1.5 text-[10px] text-[#78736A] tabular-nums">
                  [{cat.event_count}]
                </span>
              </button>
            );
          })}
        </div>

        {/* Hairline Filter Bar */}
        <EventFilters
          filters={filters}
          categories={categories}
          onChange={handleFilterChange}
          onReset={resetFilters}
        />

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#141311]">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#D9381E]">
              Live Schedule
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#141311] tracking-tight mt-0.5">
              Published Programmes
            </h2>
          </div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#4A4741] tabular-nums">
            {loading ? 'Querying...' : `${String(events.length).padStart(2, '0')} Listing${events.length === 1 ? '' : 's'}`}
          </p>
        </div>

        {error && (
          <div className="border-l-4 border-[#D9381E] bg-[#FAF9F6] border border-[#141311] p-4 font-mono text-xs text-[#8B1E2E] font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Retrieving live schedule..." />
        ) : events.length === 0 ? (
          <EmptyState
            title="No programmes match this filter"
            description="Adjust your keywords, category index, date, or venue filter to reveal available events."
            action={
              <button onClick={resetFilters} className="ev-btn-primary px-5 py-2.5">
                Reset Query
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </main>

      {/* Architectural Footer */}
      <footer className="border-t-2 border-[#141311] bg-[#141311] text-[#FAF9F6] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-display italic text-2xl font-bold">Eventra</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FAF9F6]/55 mt-1">
              Event Management & Registration Registry
            </p>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#FAF9F6]/65">
            Group 08 · React · Express · PostgreSQL
          </p>
        </div>
      </footer>
    </div>
  );
}
