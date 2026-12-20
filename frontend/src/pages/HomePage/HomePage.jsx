import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles, ArrowRight } from 'lucide-react';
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
    <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
      <Navbar />

      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden bg-[#0B1120] text-white">
        <div
          className="home-hero-image absolute inset-0 bg-cover bg-center opacity-45"
          style={{ backgroundImage: "url('/images/event-music.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1120]/95 via-[#0B1120]/75 to-[#0B1120]/45" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-semibold tracking-wide mb-5">
              <Sparkles className="h-3.5 w-3.5" />
              Discover & Reserve Live Experiences
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight leading-[1.08]">
              Unforgettable events, effortlessly managed.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Explore upcoming conferences, Qawali nights, workshops, sports tournaments, and cultural festivals. Reserve your seat in one click.
            </p>

            {/* Quick Hero Search */}
            <div className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange({ search: e.target.value })}
                  placeholder="Search events by title, topic, or venue..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-lg"
                />
              </div>
              {user ? (
                <Link
                  to={getDashboardPath()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition shadow-lg whitespace-nowrap"
                >
                  My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition shadow-lg whitespace-nowrap"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Discovery Section */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-7">
        {/* Category Chips */}
        <div className="home-category-strip flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => handleFilterChange({ category: 'all' })}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition border ${
              filters.category === 'all'
                ? 'bg-[#0B1120] text-white border-[#0B1120]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = String(filters.category) === String(cat.id);
            return (
              <button
                key={cat.id}
                onClick={() => handleFilterChange({ category: String(cat.id) })}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition border inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#0B1120] text-white border-[#0B1120]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {cat.name}
                <span className={`text-[10px] ${active ? 'text-amber-400' : 'text-slate-400'}`}>
                  {cat.event_count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Advanced Search & Filter Bar */}
        <EventFilters
          filters={filters}
          categories={categories}
          onChange={handleFilterChange}
          onReset={resetFilters}
        />

        {/* Results Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold font-display text-slate-900">
              Upcoming & Published Events
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {loading ? 'Searching events...' : `${events.length} event${events.length === 1 ? '' : 's'} found`}
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}

        {/* Events Grid */}
        {loading ? (
          <LoadingSpinner label="Loading published events..." />
        ) : events.length === 0 ? (
          <EmptyState
            title="No matching events found"
            description="Try adjusting your search keywords, category, date, or location filters."
            action={
              <button
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[#0B1120] text-white text-sm font-semibold hover:bg-slate-800 transition"
              >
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

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200/80 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">Eventra — Event Management & Registration System</p>
          <p>Group 8 University Project · React · Express · PostgreSQL</p>
        </div>
      </footer>
    </div>
  );
}
