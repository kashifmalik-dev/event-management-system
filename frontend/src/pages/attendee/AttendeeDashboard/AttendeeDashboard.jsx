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
    const ticketCode = item.ticket_id || formatTicketId(item.registration_id);

    return (
      <div key={item.registration_id} className="booking-card">
        <div className="sm:w-48 h-40 sm:h-auto shrink-0 bg-[#132A24] relative overflow-hidden">
          <img
            src={item.image_url || '/images/event-technology.jpg'}
            alt={item.title}
            onError={(e) => {
              e.currentTarget.src = '/images/event-technology.jpg';
            }}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#132A24]/75 backdrop-blur-sm text-white text-[11px] font-medium">
            {item.category_name}
          </span>
        </div>

        <div className="flex-1 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status={item.registration_status} />
                {item.checked_in && <StatusBadge status="checked_in" />}
                {item.event_status === 'cancelled' && (
                  <StatusBadge status="cancelled" label="Event Cancelled" />
                )}
              </div>
              <span className="booking-ticket-chip inline-flex items-center gap-1">
                <Ticket className="h-3 w-3" />
                {ticketCode}
              </span>
            </div>

            <Link
              to={`/events/${item.event_id}`}
              className="font-display text-lg font-bold text-[#132A24] hover:text-[#145A4A] transition-colors"
            >
              {item.title}
            </Link>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#4A635C] font-medium">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#145A4A]" />
                {formatDate(item.event_date)} · {formatTime(item.start_time)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#145A4A]" />
                {item.location}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E9EFEA]">
            <span className="text-xs text-[#6D827B]">Organized by {item.organizer_name}</span>
            <div className="flex flex-wrap items-center gap-2">
              {item.registration_status === 'confirmed' && (
                <button
                  onClick={() => setSelectedTicket(item)}
                  className="btn-primary px-3.5 py-1.5 text-xs rounded-lg"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  View Ticket
                </button>
              )}
              <Link
                to={`/events/${item.event_id}`}
                className="btn-secondary px-3.5 py-1.5 text-xs rounded-lg"
              >
                Details
              </Link>
              {canCancel && (
                <button
                  onClick={() => setCancelTarget(item)}
                  className="btn-danger-outline px-3 py-1.5 text-xs rounded-lg"
                >
                  Cancel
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
    upcoming: 'Upcoming Tickets',
    previous: 'Previous Events',
    cancelled: 'Cancelled Bookings',
  };

  return (
    <SidebarLayout
      title={tabTitles[activeTab]}
      subtitle="Track your event registrations, Ticket IDs, and check-in status."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      headerAction={
        <Link to="/" className="btn-primary px-4 py-2.5">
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
                subtitle="Active tickets ahead"
                icon={CalendarCheck}
                accent="amber"
              />
              <StatCard
                label="Confirmed"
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
              <h2 className="font-display text-lg font-bold text-[#132A24]">
                {activeTab === 'overview' ? 'All Your Bookings' : tabTitles[activeTab]}
              </h2>
              <span className="text-xs font-medium text-[#6D827B] tabular-nums">
                {bookings.length} record{bookings.length === 1 ? '' : 's'}
              </span>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading bookings..." />
            ) : bookings.length === 0 ? (
              <EmptyState
                title="No bookings here yet"
                description="Explore upcoming published events and reserve your seat in seconds."
                action={
                  <Link to="/" className="btn-accent px-4 py-2">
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
