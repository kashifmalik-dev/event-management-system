import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, Ticket } from 'lucide-react';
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F6]">
      <Navbar />

      {/* Warm Editorial Split Hero */}
      <section className="home-hero">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FBF1EE] text-[#9C3B26] text-xs font-semibold">
              <Ticket className="h-3.5 w-3.5" />
              Instant Ticket ID Check-In
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-[#1C1B18] leading-[1.08] tracking-tight">
              Discover events worth showing up for.
            </h1>

            <p className="text-base sm:text-lg text-[#5C5852] leading-relaxed max-w-lg">
              Reserve seats for tech summits, Qawali nights, sports finals, and workshops in seconds — then check in smoothly with your personal Ticket ID.
            </p>

            {/* Primary Search Bar */}
            <div className="flex flex-col sm:flex-row gap-2.5 max-w-xl pt-1">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#8C877E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange({ search: e.target.value })}
                  placeholder="Search events, venues, or topics..."
                  className="field-input w-full pl-11 pr-4 py-3"
                />
              </div>
              {user ? (
                <Link to={getDashboardPath()} className="btn-accent px-5 py-3 whitespace-nowrap">
                  My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link to="/auth" className="btn-accent px-5 py-3 whitespace-nowrap">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-[#8C877E]">
              <span>
                <strong className="text-[#1C1B18] font-semibold tabular-nums">{events.length}</strong> published events
              </span>
              <span>
                <strong className="text-[#1C1B18] font-semibold tabular-nums">{categories.length}</strong> categories
              </span>
              <span>Free instant booking</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="home-hero-photo relative aspect-[16/11] bg-[#1C1B18]">
              <img
                src="/images/event-music.jpg"
                alt="Evening cultural concert courtyard"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1B18]/65 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs font-medium text-white/80">Featured Experience</p>
                  <p className="font-display text-xl font-bold mt-0.5">Live Concerts & Cultural Evenings</p>
                </div>
                <span className="shrink-0 px-3 py-1 rounded-full bg-white/95 text-[#1C1B18] text-xs font-semibold">
                  Open Now
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Discovery Section */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
        {/* Category Filter Pills */}
        <div className="home-category-strip flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => handleFilterChange({ category: 'all' })}
            className={`home-category-pill ${filters.category === 'all' ? 'home-category-pill--active' : ''}`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = String(filters.category) === String(cat.id);
            return (
              <button
                key={cat.id}
                onClick={() => handleFilterChange({ category: String(cat.id) })}
                className={`home-category-pill ${active ? 'home-category-pill--active' : ''}`}
              >
                <span>{cat.name}</span>
                <span className={`text-[11px] tabular-nums ${active ? 'text-white/75' : 'text-[#8C877E]'}`}>
                  {cat.event_count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Full Search & Filter Bar */}
        <EventFilters
          filters={filters}
          categories={categories}
          onChange={handleFilterChange}
          onReset={resetFilters}
        />

        {/* Heading */}
        <div className="flex items-end justify-between pt-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1C1B18]">
              Upcoming Events
            </h2>
            <p className="text-sm text-[#5C5852] mt-0.5 tabular-nums">
              {loading ? 'Updating list...' : `${events.length} event${events.length === 1 ? '' : 's'} available`}
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-[#FAEEF0] border border-[#EBC9CE] px-4 py-3 text-sm text-[#9B2C3B] font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading events..." />
        ) : events.length === 0 ? (
          <EmptyState
            title="No matching events found"
            description="Try clearing a filter or searching with different keywords."
            action={
              <button onClick={resetFilters} className="btn-primary px-4 py-2">
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-[#E6E2DC] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8C877E]">
          <p className="font-semibold text-[#1C1B18]">Eventra — Event Management & Registration System</p>
          <p>Group 8 · React · Node.js · Express · PostgreSQL</p>
        </div>
      </footer>
    </div>
  );
}
