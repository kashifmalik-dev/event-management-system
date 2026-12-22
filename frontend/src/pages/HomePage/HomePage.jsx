import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  ArrowDown,
  Calendar,
  MapPin,
  Ticket,
  Users,
} from 'lucide-react';
import Navbar from '../../components/common/Navbar/Navbar';
import EventCard from '../../components/common/EventCard/EventCard';
import EventFilters from '../../components/events/EventFilters/EventFilters';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState/EmptyState';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatTime } from '../../utils/formatters';
import './HomePage.css';

const FALLBACK_SLIDES = [
  {
    id: null,
    category_name: 'Music & Culture',
    title: 'Annual Sufi & Qawali Night',
    location: 'Central Heritage Courtyard',
    image_url: '/images/event-music.jpg',
    subtitle: 'Lantern-lit evenings & live heritage ensembles',
  },
  {
    id: null,
    category_name: 'Technology',
    title: 'AI & Future Web Summit',
    location: 'Main Auditorium, Innovation Block',
    image_url: '/images/event-technology.jpg',
    subtitle: 'Keynotes, live engineering labs & campus founders',
  },
  {
    id: null,
    category_name: 'Sports',
    title: 'Inter-University Champions Cup',
    location: 'University Sports Arena',
    image_url: '/images/event-sports.jpg',
    subtitle: 'Floodlit finals & reserved spectator seating',
  },
  {
    id: null,
    category_name: 'Food',
    title: 'Twilight Artisan Food Festival',
    location: 'Campus Lawn Promenade',
    image_url: '/images/event-food.jpg',
    subtitle: 'Curated culinary stalls beneath warm string lights',
  },
];

export default function HomePage() {
  const { user, getDashboardPath } = useAuth();
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [slideIdx, setSlideIdx] = useState(0);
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

      // Preserve unfiltered pool for hero showcase rotation
      if (!filters.search && filters.category === 'all' && !filters.date && !filters.location) {
        setFeaturedEvents(data.events.slice(0, 4));
      }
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

  const slides = useMemo(() => {
    if (featuredEvents.length > 0) return featuredEvents;
    return FALLBACK_SLIDES;
  }, [featuredEvents]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(id);
  }, [slides.length]);

  const activeSlide = slides[slideIdx % slides.length] || FALLBACK_SLIDES[0];

  const totalOpenSeats = useMemo(
    () =>
      events.reduce(
        (sum, ev) => sum + Math.max(Number(ev.capacity || 0) - Number(ev.registered_count || 0), 0),
        0
      ),
    [events]
  );

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetFilters = () => {
    setFilters({ search: '', category: 'all', date: '', location: '' });
  };

  const scrollToEvents = () => {
    const el = document.getElementById('upcoming-events');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    scrollToEvents();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F5]">
      <Navbar />

      {/* Impressive Forest Emerald & Copper Cinematic Hero */}
      <section className="home-hero">
        {/* Crossfading ambient photo backdrop */}
        {slides.map((s, idx) => (
          <div
            key={`bg-${s.id || s.title}-${idx}`}
            className={`home-hero-bg-layer ${idx === slideIdx % slides.length ? 'home-hero-bg-layer--active' : ''}`}
            style={{ backgroundImage: `url('${s.image_url || '/images/event-music.jpg'}')` }}
          />
        ))}
        <div className="home-hero-scrim" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy + Integrated Search */}
            <div className="lg:col-span-7 space-y-6">
              <div className="home-hero-eyebrow">
                <span className="home-hero-pulse" />
                <span>Live registrations open across {categories.length || 7} categories</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.7rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-white">
                Gatherings crafted to be{' '}
                <span className="home-hero-accent-text">remembered</span>.
              </h1>

              <p className="text-base sm:text-lg text-white/78 leading-relaxed max-w-xl">
                Explore campus summits, Qawali evenings, sports finals, and culinary festivals. Reserve your seat in one click and breeze through entry with your personal Ticket ID.
              </p>

              {/* Floating White Search Bar */}
              <form onSubmit={handleHeroSearchSubmit} className="home-hero-search-shell max-w-xl">
                <div className="relative flex-1">
                  <Search className="h-[18px] w-[18px] text-[#6D827B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) => handleFilterChange({ search: e.target.value })}
                    placeholder="Search events, venues, or topics..."
                    className="home-hero-search-input"
                  />
                </div>
                <button type="submit" className="home-hero-cta">
                  Explore Events
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Secondary Quick Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user ? (
                  <Link to={getDashboardPath()} className="home-hero-ghost-btn">
                    Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <Link to="/auth" className="home-hero-ghost-btn">
                    Sign In or Create Account
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <button type="button" onClick={scrollToEvents} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white px-2 py-2 transition">
                  <ArrowDown className="h-3.5 w-3.5 text-[#DF8D5B]" />
                  Browse schedule
                </button>
              </div>
            </div>

            {/* Right Interactive Showcase Stage */}
            <div className="lg:col-span-5 relative">
              {/* Floating Ticket ID Preview Chip (Desktop) */}
              <div className="home-hero-ticket-pill hidden sm:flex items-center gap-3 px-3.5 py-2.5 absolute -top-4 -left-5 z-20">
                <div className="h-9 w-9 rounded-lg bg-[#E7F3EF] text-[#145A4A] flex items-center justify-center shrink-0">
                  <Ticket className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6D827B]">
                    Instant Pass
                  </p>
                  <p className="font-mono text-xs font-bold tracking-wider text-[#132A24] mt-0.5">
                    EVT-00012
                  </p>
                </div>
              </div>

              {/* Framed Crossfading Stage */}
              <div className="home-hero-stage aspect-[4/4.2] sm:aspect-[4/4.1] relative">
                {slides.map((s, idx) => (
                  <img
                    key={`slide-${s.id || s.title}-${idx}`}
                    src={s.image_url || '/images/event-music.jpg'}
                    alt={s.title}
                    onError={(e) => {
                      e.currentTarget.src = '/images/event-music.jpg';
                    }}
                    className={`home-hero-slide-img ${idx === slideIdx % slides.length ? 'home-hero-slide-img--active' : ''}`}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-[#091C17]/95 via-[#091C17]/20 to-transparent" />

                {/* Top Category Tag */}
                <div className="absolute top-4 right-4 z-10">
                  <span className="px-3 py-1 rounded-full bg-white/95 text-[#132A24] text-[11px] font-semibold shadow-sm">
                    {activeSlide.category_name || 'Featured'}
                  </span>
                </div>

                {/* Bottom Glass Spotlight Card */}
                <div className="home-hero-spotlight absolute bottom-4 left-4 right-4 p-4 sm:p-5 z-10 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#EBC3A8]">
                      Spotlight Event
                    </p>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug mt-0.5 line-clamp-1">
                      {activeSlide.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80">
                    {activeSlide.event_date ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#DF8D5B]" />
                        {formatDate(activeSlide.event_date)}
                        {activeSlide.start_time ? ` · ${formatTime(activeSlide.start_time)}` : ''}
                      </span>
                    ) : (
                      <span>{activeSlide.subtitle}</span>
                    )}
                    <span className="inline-flex items-center gap-1.5 truncate max-w-full">
                      <MapPin className="h-3.5 w-3.5 text-[#DF8D5B] shrink-0" />
                      <span className="truncate">{activeSlide.location}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    {/* Slide Indicators */}
                    <div className="flex items-center gap-1.5">
                      {slides.map((s, idx) => (
                        <button
                          key={`dot-${s.id || s.title}-${idx}`}
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          aria-label={`Show slide ${idx + 1}`}
                          className={`home-hero-dot ${idx === slideIdx % slides.length ? 'home-hero-dot--active' : ''}`}
                        />
                      ))}
                    </div>

                    {activeSlide.id ? (
                      <Link
                        to={`/events/${activeSlide.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5D5BE] hover:text-white transition whitespace-nowrap"
                      >
                        View Event
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-white/75">
                        <Users className="h-3.5 w-3.5" /> Open soon
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Grounded Bottom Metrics Bar */}
          <div className="mt-12 pt-7 border-t border-white/14 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {events.length}
              </p>
              <p className="text-xs text-white/68 mt-0.5">Published events</p>
            </div>
            <div className="home-hero-stat">
              <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {categories.length || 7}
              </p>
              <p className="text-xs text-white/68 mt-0.5">Curated categories</p>
            </div>
            <div className="home-hero-stat">
              <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {totalOpenSeats}
              </p>
              <p className="text-xs text-white/68 mt-0.5">Open seats available</p>
            </div>
            <div className="home-hero-stat">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#EBC3A8]">
                Instant
              </p>
              <p className="text-xs text-white/68 mt-0.5">Ticket ID check-in</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Discovery Section */}
      <main id="upcoming-events" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6 scroll-mt-16">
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
                <span className={`text-[11px] tabular-nums ${active ? 'text-white/75' : 'text-[#6D827B]'}`}>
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
            <h2 className="font-display text-2xl font-bold text-[#132A24]">
              Upcoming Events
            </h2>
            <p className="text-sm text-[#4A635C] mt-0.5 tabular-nums">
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

      <footer className="border-t border-[#D7E0D8] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6D827B]">
          <p className="font-semibold text-[#132A24]">Eventra — Event Management & Registration System</p>
          <p>Group 8 · React · Node.js · Express · PostgreSQL</p>
        </div>
      </footer>
    </div>
  );
}
