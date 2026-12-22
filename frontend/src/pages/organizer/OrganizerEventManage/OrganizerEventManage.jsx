import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Search, Users, CheckCircle2, XCircle, Armchair } from 'lucide-react';
import Navbar from '../../../components/common/Navbar/Navbar';
import StatCard from '../../../components/common/StatCard/StatCard';
import StatusBadge from '../../../components/common/StatusBadge/StatusBadge';
import AttendeeTable from '../../../components/events/AttendeeTable/AttendeeTable';
import TicketCheckInDesk from '../../../components/events/TicketCheckInDesk/TicketCheckInDesk';
import ConfirmDialog from '../../../components/common/ConfirmDialog/ConfirmDialog';
import LoadingSpinner from '../../../components/common/LoadingSpinner/LoadingSpinner';
import api from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { formatDate, formatTime } from '../../../utils/formatters';
import './OrganizerEventManage.css';

export default function OrganizerEventManage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState({});
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    checkedIn: 'all',
  });

  const loadAttendees = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.status !== 'all') params.status = filters.status;
      if (filters.checkedIn !== 'all') params.checkedIn = filters.checkedIn;

      const { data } = await api.get(`/events/${id}/attendees`, { params });
      setEvent(data.event);
      setStats(data.stats);
      setAttendees(data.attendees);
    } catch (err) {
      toast.error(err.userMessage || 'Unable to load attendees.');
    } finally {
      setLoading(false);
    }
  }, [id, filters, toast]);

  useEffect(() => {
    const t = setTimeout(loadAttendees, 180);
    return () => clearTimeout(t);
  }, [loadAttendees]);

  const handleToggleCheckIn = async (registrationId, checked_in) => {
    setBusyId(registrationId);
    try {
      const { data } = await api.patch(`/registrations/${registrationId}/check-in`, { checked_in });
      toast.success(data.message);
      await loadAttendees();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to update check-in status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelRegistration = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.registration_id);
    try {
      const { data } = await api.patch(`/registrations/${cancelTarget.registration_id}/cancel`);
      toast.success(data.message);
      setCancelTarget(null);
      await loadAttendees();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to cancel registration.');
    } finally {
      setBusyId(null);
    }
  };

  const backPath = user?.role === 'admin' ? '/admin' : '/organizer';
  const checkInPct =
    stats.confirmed_count > 0 ? Math.round((stats.checked_in_count / stats.confirmed_count) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-9 space-y-7">
        <div className="gate-ops-header">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#4A4741] hover:text-[#D9381E] mb-3 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Console
          </Link>
          {event && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141311] tracking-tight">
                    {event.title}
                  </h1>
                  <StatusBadge status={event.status} />
                </div>
                <p className="font-mono text-xs text-[#4A4741] mt-2 tabular-nums">
                  {formatDate(event.event_date)} · {formatTime(event.start_time)} – {formatTime(event.end_time)} · {event.location}
                </p>
              </div>
              <Link
                to={`/events/${event.id}`}
                className="ev-btn-ghost px-4 py-2.5 self-start"
              >
                Public Dossier →
              </Link>
            </div>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Confirmed" value={stats.confirmed_count || 0} subtitle="ACTIVE TICKETS" icon={Users} accent="indigo" />
          <StatCard
            label="Checked In"
            value={stats.checked_in_count || 0}
            subtitle={`${checkInPct}% OF CONFIRMED`}
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            label="Open Seats"
            value={stats.available_seats ?? '—'}
            subtitle={`CAPACITY ${stats.capacity || 0}`}
            icon={Armchair}
            accent="amber"
          />
          <StatCard label="Voided" value={stats.cancelled_count || 0} subtitle="CANCELLED PASSES" icon={XCircle} accent="rose" />
        </div>

        {/* Ticket ID Verification & Inline Seat Upgrade */}
        {event && event.status !== 'cancelled' && (
          <TicketCheckInDesk
            lockedEventId={event.id}
            selectedEvent={event}
            onCheckedIn={loadAttendees}
            onSeatsUpdated={loadAttendees}
          />
        )}

        {/* Hairline Filter Bar */}
        <div className="gate-ops-filters grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#141311]/15">
          <div className="relative flex items-center">
            <Search className="h-3.5 w-3.5 text-[#D9381E] absolute left-3.5" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Search attendee name or email..."
              className="w-full pl-10 pr-3 py-3 bg-transparent text-sm focus:outline-none focus:bg-white"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            className="px-4 py-3 bg-transparent font-mono text-xs font-semibold uppercase tracking-wider focus:outline-none focus:bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed Only</option>
            <option value="cancelled">Cancelled Only</option>
          </select>
          <select
            value={filters.checkedIn}
            onChange={(e) => setFilters((p) => ({ ...p, checkedIn: e.target.value }))}
            className="px-4 py-3 bg-transparent font-mono text-xs font-semibold uppercase tracking-wider focus:outline-none focus:bg-white"
          >
            <option value="all">All Check-In States</option>
            <option value="true">Checked In</option>
            <option value="false">Not Checked In</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading attendee ledger..." />
        ) : (
          <AttendeeTable
            attendees={attendees}
            busyId={busyId}
            eventCancelled={event?.status === 'cancelled'}
            onToggleCheckIn={handleToggleCheckIn}
            onCancelRegistration={(row) => setCancelTarget(row)}
          />
        )}
      </main>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelRegistration}
        title="Void Attendee Pass?"
        message={`Cancel ${cancelTarget?.attendee_name}'s booking? They will receive a dispatch and their seat will reopen.`}
        confirmText="Void Pass"
        loading={busyId === cancelTarget?.registration_id}
      />
    </div>
  );
}
