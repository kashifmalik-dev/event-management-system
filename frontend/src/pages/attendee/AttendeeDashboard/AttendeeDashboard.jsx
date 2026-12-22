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
    { key: 'browse', label: 'Browse Index', icon: Compass, to: '/' },
  ];

  const stats = dashboard?.stats || {};

  const renderBookingCard = (item) => {
    const canCancel =
      item.registration_status === 'confirmed' &&
      item.event_status !== 'cancelled' &&
      item.event_status !== 'completed';
    const ticketCode = item.ticket_id || formatTicketId(item.registration_id);

    return (
      <div key={item.registration_id} className="passbook-card overflow-hidden">
        <div className="sm:w-44 h-36 sm:h-auto shrink-0 bg-[#141311] relative overflow-hidden sm:border-r border-[#141311]">
          <img
            src={item.image_url || '/images/event-technology.jpg'}
            alt={item.title}
            onError={(e) => {
              e.currentTarget.src = '/images/event-technology.jpg';
            }}
            className="w-full h-full object-cover opacity-90"
          />
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#FAF9F6] text-[#141311] border border-[#141311] font-mono text-[9px] font-bold uppercase tracking-[0.12em]">
            {item.category_name}
          </span>
        </div>

        <div className="flex-1 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <StatusBadge status={item.registration_status} />
              {item.checked_in && <StatusBadge status="checked_in" />}
              {item.event_status === 'cancelled' && (
                <StatusBadge status="cancelled" label="Event Cancelled" />
              )}
            </div>

            <Link
              to={`/events/${item.event_id}`}
              className="font-display text-xl font-bold text-[#141311] hover:text-[#D9381E] transition"
            >
              {item.title}
            </Link>

            <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[11px] text-[#4A4741]">
              <span className="flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#D9381E]" />
                {formatDate(item.event_date)} · {formatTime(item.start_time)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#D9381E]" />
                {item.location}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#141311]/12">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#78736A]">
              Curator: {item.organizer_name}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/events/${item.event_id}`}
                className="ev-btn-ghost px-3 py-1.5 text-[10px]"
              >
                Dossier
              </Link>
              {canCancel && (
                <button
                  onClick={() => setCancelTarget(item)}
                  className="px-3 py-1.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
                >
                  Void
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Carbon Tear-Off Ticket Stub */}
        <div className="passbook-stub">
          <span className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-[#D9381E]">
            Ticket ID
          </span>
          <span className="font-mono text-sm font-bold tracking-[0.1em] text-[#FAF9F6]">
            {ticketCode}
          </span>
          {item.registration_status === 'confirmed' ? (
            <button
              onClick={() => setSelectedTicket(item)}
              className="mt-1.5 w-full py-2 px-3 bg-[#FAF9F6] text-[#141311] hover:bg-[#D9381E] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Ticket className="h-3 w-3" />
              Open Pass
            </button>
          ) : (
            <span className="font-mono text-[9px] uppercase tracking-widest text-[#FAF9F6]/45 mt-1">
              Inactive
            </span>
          )}
        </div>
      </div>
    );
  };

  const tabTitles = {
    overview: 'My Passbook',
    upcoming: 'Upcoming Tickets',
    previous: 'Previous Events',
    cancelled: 'Cancelled Passes',
  };

  return (
    <SidebarLayout
      title={tabTitles[activeTab]}
      subtitle="Track your reservations, admission Ticket IDs, and check-in history."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      headerAction={
        <Link to="/" className="ev-btn-primary px-4 py-2.5 inline-flex items-center justify-center gap-2">
          <Compass className="h-4 w-4" />
          Browse Index
        </Link>
      }
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Opening passbook..." />
      ) : (
        <div className="space-y-9">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Upcoming"
                value={stats.upcoming_count || 0}
                subtitle="ACTIVE PASSES AHEAD"
                icon={CalendarCheck}
                accent="amber"
              />
              <StatCard
                label="Confirmed"
                value={stats.total_confirmed || 0}
                subtitle="TOTAL BOOKED SEATS"
                icon={Ticket}
                accent="indigo"
              />
              <StatCard
                label="Checked In"
                value={stats.checked_in_count || 0}
                subtitle="VERIFIED ARRIVALS"
                icon={CheckCircle2}
                accent="emerald"
              />
              <StatCard
                label="Voided"
                value={stats.cancelled_count || 0}
                subtitle="RELEASED BOOKINGS"
                icon={XCircle}
                accent="rose"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#141311]/25">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#141311]">
                {activeTab === 'overview' ? 'All Issued Passes' : tabTitles[activeTab]}
              </h2>
              <span className="font-mono text-[11px] font-semibold text-[#78736A] tabular-nums">
                {String(bookings.length).padStart(2, '0')} RECORD{bookings.length === 1 ? '' : 'S'}
              </span>
            </div>

            {loading ? (
              <LoadingSpinner label="Fetching passes..." />
            ) : bookings.length === 0 ? (
              <EmptyState
                title="Your passbook is empty"
                description="Browse published programmes and reserve your seat to receive an instant Ticket ID."
                action={
                  <Link to="/" className="ev-btn-primary px-5 py-2.5 inline-block">
                    Explore Programmes
                  </Link>
                }
              />
            ) : (
              <div className="space-y-5">{bookings.map(renderBookingCard)}</div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Void Booking?"
        message={`Cancel your reservation for "${cancelTarget?.title}"? Your seat will be released immediately.`}
        confirmText="Void Pass"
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
