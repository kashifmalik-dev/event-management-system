import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  UserCheck,
  ShieldCheck,
  AlertTriangle,
  Ticket,
} from 'lucide-react';
import Navbar from '../../components/common/Navbar/Navbar';
import StatusBadge from '../../components/common/StatusBadge/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog/ConfirmDialog';
import TicketModal from '../../components/events/TicketModal/TicketModal';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatTime, formatDateTime, formatTicketId } from '../../utils/formatters';
import './EventDetailsPage.css';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshAuth } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
    } catch (err) {
      setError(err.userMessage || 'Unable to load event details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async () => {
    if (!user) {
      navigate('/auth', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }
    setActionBusy(true);
    try {
      const { data } = await api.post(`/events/${id}/register`);
      toast.success(data.message);
      await loadEvent();
      await refreshAuth();
    } catch (err) {
      toast.error(err.userMessage || 'Could not register for event.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!event?.my_registration_id) return;
    setActionBusy(true);
    try {
      const { data } = await api.patch(`/registrations/${event.my_registration_id}/cancel`);
      toast.success(data.message);
      setConfirmCancelOpen(false);
      await loadEvent();
      await refreshAuth();
    } catch (err) {
      toast.error(err.userMessage || 'Could not cancel registration.');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F5F7F5]">
        <Navbar />
        <LoadingSpinner label="Loading event details..." />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F5F7F5]">
        <Navbar />
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="event-details-panel p-10">
            <AlertTriangle className="h-9 w-9 text-[#145A4A] mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-[#132A24]">
              {error || 'Event not found'}
            </h2>
            <Link to="/" className="btn-primary mt-5 px-5 py-2.5">
              <ArrowLeft className="h-4 w-4" /> Back to Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const registered = Number(event.registered_count || 0);
  const capacity = Number(event.capacity || 1);
  const seatsLeft = Math.max(capacity - registered, 0);
  const fillPct = Math.min(Math.round((registered / capacity) * 100), 100);
  const isFull = seatsLeft === 0;
  const isConfirmed = event.my_registration_status === 'confirmed';
  const isOwnerOrAdmin = user && (user.role === 'admin' || user.id === event.organizer_id);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F5]">
      <Navbar />

      {/* Cover Banner */}
      <section className="event-details-hero relative text-white overflow-hidden">
        <img
          src={event.image_url || '/images/event-technology.jpg'}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.src = '/images/event-technology.jpg';
          }}
          className="event-details-hero-img absolute inset-0 w-full h-full opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#132A24] via-[#132A24]/65 to-[#132A24]/25" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white mb-6 transition"
          >
            <ArrowLeft className="h-4 w-4" /> Back to all events
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-xs font-semibold border border-white/20">
              {event.category_name}
            </span>
            <StatusBadge status={event.status} />
            {isConfirmed && <StatusBadge status="confirmed" label="You're Registered" />}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl leading-tight">
            {event.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-white/90 font-medium">
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#8ECBB9]" />
              {formatDate(event.event_date)}
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#8ECBB9]" />
              {formatTime(event.start_time)} – {formatTime(event.end_time)}
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#8ECBB9]" />
              {event.location}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="event-details-panel p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#132A24] mb-3">
              About This Event
            </h2>
            <p className="text-[#4A635C] leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          <div className="event-details-panel p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-[#6D827B] uppercase tracking-wider mb-1.5">
                Venue & Check-In
              </p>
              <p className="text-base font-bold text-[#132A24]">{event.location}</p>
              <p className="text-xs text-[#4A635C] mt-1 leading-relaxed">
                Arrive 15 minutes early and share your Ticket ID at the entrance desk.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#6D827B] uppercase tracking-wider mb-1.5">
                Organized By
              </p>
              <p className="text-base font-bold text-[#132A24]">{event.organizer_name}</p>
              <p className="text-xs text-[#4A635C] mt-1">{event.organizer_email}</p>
            </div>
          </div>
        </div>

        {/* Sticky Registration Panel */}
        <aside className="lg:col-span-1">
          <div className="event-details-panel sticky top-24 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4A635C]">Seat Availability</span>
              <span className={`text-sm font-bold ${isFull ? 'text-[#9B2C3B]' : 'text-[#145A4A]'}`}>
                {isFull ? 'Sold Out' : `${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`}
              </span>
            </div>

            <div>
              <div className="h-2 w-full rounded-full bg-[#E9EFEA] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${fillPct}%`,
                    backgroundColor: isFull ? '#9B2C3B' : fillPct >= 75 ? '#C26D3A' : '#145A4A',
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[#4A635C] font-medium tabular-nums">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {registered} registered
                </span>
                <span>Capacity: {capacity}</span>
              </div>
            </div>

            {isOwnerOrAdmin ? (
              <div className="space-y-3 pt-1">
                <div className="rounded-xl bg-[#E9EFEA] p-3.5 flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#132A24] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#4A635C] leading-relaxed">
                    You manage this event. <strong className="text-[#132A24] tabular-nums">{event.checked_in_count || 0} of {registered}</strong> attendees are checked in.
                  </p>
                </div>
                <Link
                  to={
                    user.role === 'admin'
                      ? `/admin/events/${event.id}/attendees`
                      : `/organizer/events/${event.id}/attendees`
                  }
                  className="btn-primary w-full py-3"
                >
                  <UserCheck className="h-4 w-4" />
                  Manage Attendees & Check-In
                </Link>
              </div>
            ) : isConfirmed ? (
              <div className="space-y-3 pt-1">
                <div className="rounded-xl bg-[#E7F3EF] border border-[#BCDAD0] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#145A4A] font-bold text-sm">
                    <CheckCircle2 className="h-4 w-4" />
                    Registration Confirmed
                  </div>
                  <p className="text-xs text-[#145A4A]">
                    Ticket ID:{' '}
                    <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-[#BCDAD0] text-[#132A24]">
                      {event.my_ticket_id || formatTicketId(event.my_registration_id)}
                    </span>
                  </p>
                  <p className="text-xs text-[#145A4A]/85">
                    Booked on {formatDateTime(event.my_registration_date)}
                  </p>
                  {event.my_checked_in && (
                    <p className="text-xs font-semibold text-[#132A24] pt-1">
                      Checked in on {formatDateTime(event.my_check_in_time)}
                    </p>
                  )}
                </div>

                <button onClick={() => setTicketOpen(true)} className="btn-primary w-full py-2.5">
                  <Ticket className="h-4 w-4" />
                  View Ticket Pass
                </button>

                {event.status !== 'cancelled' && (
                  <button
                    onClick={() => setConfirmCancelOpen(true)}
                    className="btn-danger-outline w-full py-2.5"
                  >
                    Cancel Registration
                  </button>
                )}
              </div>
            ) : user && user.role !== 'attendee' ? (
              <div className="rounded-xl bg-[#E9EFEA] p-3.5 text-xs text-[#4A635C] leading-relaxed">
                Signed in as <strong className="capitalize text-[#132A24]">{user.role}</strong>. Event registration is available for attendee accounts.
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                {event.my_registration_status === 'cancelled' && (
                  <p className="text-xs text-[#8F5A12] bg-[#FBF4E6] border border-[#EDD9B3] rounded-xl px-3 py-2">
                    Your previous booking was cancelled. You can re-register while seats are open.
                  </p>
                )}
                <button
                  onClick={handleRegister}
                  disabled={actionBusy || isFull || event.status !== 'published'}
                  className="btn-accent w-full py-3.5"
                >
                  {actionBusy
                    ? 'Reserving seat...'
                    : !user
                    ? 'Sign In to Register'
                    : event.status !== 'published'
                    ? 'Registration Closed'
                    : isFull
                    ? 'Event Full'
                    : 'Register Now'}
                </button>
              </div>
            )}
          </div>
        </aside>
      </main>

      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelBooking}
        title="Cancel Registration?"
        message={`Are you sure you want to cancel your registration for "${event.title}"? Your seat will be released immediately.`}
        confirmText="Yes, Cancel Booking"
        loading={actionBusy}
      />

      <TicketModal
        isOpen={ticketOpen}
        onClose={() => setTicketOpen(false)}
        ticket={{
          ...event,
          registration_id: event.my_registration_id,
          ticket_id: event.my_ticket_id || formatTicketId(event.my_registration_id),
          registration_status: event.my_registration_status,
          checked_in: event.my_checked_in,
          check_in_time: event.my_check_in_time,
        }}
        attendeeName={user?.name}
      />
    </div>
  );
}
