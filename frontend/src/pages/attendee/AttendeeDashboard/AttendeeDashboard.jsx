import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  History,
  XCircle,
  Compass,
  MapPin,
  Clock,
  CheckCircle2,
  Ticket,
} from 'lucide-react';
import SidebarLayout from '../../../components/common/SidebarLayout/SidebarLayout';
import StatCard from '../../../components/common/StatCard/StatCard';
import StatusBadge from '../../../components/common/StatusBadge/StatusBadge';
import LoadingSpinner from '../../../components/common/LoadingSpinner/LoadingSpinner';
import EmptyState from '../../../components/common/EmptyState/EmptyState';
import ConfirmDialog from '../../../components/common/ConfirmDialog/ConfirmDialog';
import TicketModal from '../../../components/events/TicketModal/TicketModal';
import api from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { formatDate, formatTime, formatTicketId } from '../../../utils/formatters';
import './AttendeeDashboard.css';

export default function AttendeeDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, regRes] = await Promise.all([
        api.get('/dashboard/attendee'),
        api.get('/registrations/my', {
          params: { filter: activeTab === 'overview' ? 'all' : activeTab },
        }),
      ]);
      setDashboard(dashRes.data);
      setBookings(regRes.data.registrations);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.patch(`/registrations/${cancelTarget.registration_id}/cancel`);
      toast.success(data.message);
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Could not cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'upcoming',
      label: 'Upcoming Tickets',
      icon: CalendarCheck,
      badge: dashboard?.stats?.upcoming_count || 0,
    },
    { key: 'previous', label: 'Previous Events', icon: History },
    { key: 'cancelled', label: 'Cancelled', icon: XCircle },
    { key: 'browse', label: 'Browse Events', icon: Compass, to: '/' },
  ];

  const stats = dashboard?.stats || {};

  const renderBookingCard = (item) => {
    const canCancel =
      item.registration_status === 'confirmed' &&
      item.event_status !== 'cancelled' &&
      item.event_status !== 'completed';

    return (
      <div
        key={item.registration_id}
        className="attendee-booking-card flex flex-col sm:flex-row rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition"
      >
        <div className="sm:w-48 h-40 sm:h-auto shrink-0 bg-slate-900 relative overflow-hidden">
          <img
            src={item.image_url || '/images/event-technology.jpg'}
            alt={item.title}
            onError={(e) => {
              e.currentTarget.src = '/images/event-technology.jpg';
            }}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-slate-950/75 text-white text-[10px] font-semibold">
            {item.category_name}
          </span>
        </div>

        <div className="flex-1 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status={item.registration_status} />
                {item.checked_in && <StatusBadge status="checked_in" />}
                {item.event_status === 'cancelled' && (
                  <StatusBadge status="cancelled" label="Event Cancelled" />
                )}
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-200 font-mono text-xs font-bold text-amber-800">
                <Ticket className="h-3 w-3" />
                {item.ticket_id || formatTicketId(item.registration_id)}
              </span>
            </div>

            <Link
              to={`/events/${item.event_id}`}
              className="text-lg font-bold font-display text-slate-900 hover:text-indigo-700 transition"
            >
              {item.title}
            </Link>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600 font-medium">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                {formatDate(item.event_date)} · {formatTime(item.start_time)}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-amber-600" />
                {item.location}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">Organized by {item.organizer_name}</span>
            <div className="flex flex-wrap items-center gap-2">
              {item.registration_status === 'confirmed' && (
                <button
                  onClick={() => setSelectedTicket(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 text-white text-xs font-semibold transition"
                >
                  <Ticket className="h-3.5 w-3.5 text-amber-400" />
                  View Ticket
                </button>
              )}
              <Link
                to={`/events/${item.event_id}`}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
              >
                View Details
              </Link>
              {canCancel && (
                <button
                  onClick={() => setCancelTarget(item)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const tabTitles = {
    overview: 'My Dashboard',
    upcoming: 'Upcoming Bookings',
    previous: 'Previous Events',
    cancelled: 'Cancelled Bookings',
  };

  return (
    <SidebarLayout
      title={tabTitles[activeTab]}
      subtitle="Track your event registrations, schedules, and check-in status."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      headerAction={
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1120] hover:bg-slate-800 text-white text-sm font-semibold transition shadow-sm"
        >
          <Compass className="h-4 w-4" />
          Browse Events
        </Link>
      }
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <div className="space-y-8">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Upcoming"
                value={stats.upcoming_count || 0}
                subtitle="Active bookings ahead"
                icon={CalendarCheck}
                accent="amber"
              />
              <StatCard
                label="Total Confirmed"
                value={stats.total_confirmed || 0}
                subtitle="All confirmed seats"
                icon={Ticket}
                accent="indigo"
              />
              <StatCard
                label="Checked In"
                value={stats.checked_in_count || 0}
                subtitle="Events attended"
                icon={CheckCircle2}
                accent="emerald"
              />
              <StatCard
                label="Cancelled"
                value={stats.cancelled_count || 0}
                subtitle="Released bookings"
                icon={XCircle}
                accent="rose"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-display text-slate-900">
                {activeTab === 'overview' ? 'All Your Bookings' : tabTitles[activeTab]}
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {bookings.length} record{bookings.length === 1 ? '' : 's'}
              </span>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading bookings..." />
            ) : bookings.length === 0 ? (
              <EmptyState
                title="No bookings here yet"
                description="Explore upcoming published events and reserve your seat in one click."
                action={
                  <Link
                    to="/"
                    className="px-4 py-2 rounded-xl bg-[#0B1120] text-white text-sm font-semibold hover:bg-slate-800 transition"
                  >
                    Explore Events
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">{bookings.map(renderBookingCard)}</div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Booking?"
        message={`Are you sure you want to cancel your registration for "${cancelTarget?.title}"?`}
        confirmText="Yes, Cancel"
        loading={cancelling}
      />

      <TicketModal
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
        attendeeName={user?.name}
      />
    </SidebarLayout>
  );
}
