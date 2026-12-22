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
      <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
        <Navbar />
        <LoadingSpinner label="Loading event details..." />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <div className="rounded-2xl bg-white border border-slate-200 p-10 shadow-sm">
            <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-slate-900 font-display">{error || 'Event not found'}</h2>
            <Link
              to="/"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1120] text-white text-sm font-semibold hover:bg-slate-800 transition"
            >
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
    <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
      <Navbar />

      {/* Hero Banner */}
      <section className="relative bg-[#0B1120] text-white overflow-hidden">
        <img
          src={event.image_url || '/images/event-technology.jpg'}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.src = '/images/event-technology.jpg';
          }}
          className="event-details-hero-img absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/65 to-[#0B1120]/30" />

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

          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight max-w-3xl leading-tight">
            {event.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-white/90 font-medium">
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-amber-400" />
              {formatDate(event.event_date)}
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-400" />
              {formatTime(event.start_time)} – {formatTime(event.end_time)}
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-amber-400" />
              {event.location}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold font-display text-slate-900 mb-3">About This Event</h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">{event.description}</p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Venue & Access</p>
              <p className="text-base font-bold text-slate-900">{event.location}</p>
              <p className="text-xs text-slate-500 mt-1">Arrive 15 minutes early for smooth check-in.</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Organized By</p>
              <p className="text-base font-bold text-slate-900">{event.organizer_name}</p>
              <p className="text-xs text-slate-500 mt-1">{event.organizer_email}</p>
            </div>
          </div>
        </div>

        {/* Right Sticky Registration Panel */}
        <aside className="lg:col-span-1">
          <div className="event-details-register-panel sticky top-24 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-md space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Seat Availability
              </span>
              <span className={`text-sm font-bold ${isFull ? 'text-rose-600' : 'text-emerald-700'}`}>
                {isFull ? 'Sold Out' : `${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`}
              </span>
            </div>

            <div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isFull ? 'bg-rose-500' : fillPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {registered} registered
                </span>
                <span>Capacity: {capacity}</span>
              </div>
            </div>

            {/* Action Area by Role & State */}
            {isOwnerOrAdmin ? (
              <div className="space-y-3 pt-2">
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3.5 flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-indigo-800 leading-relaxed font-medium">
                    You manage this event. {event.checked_in_count || 0} of {registered} attendees have checked in.
                  </p>
                </div>
                <Link
                  to={`/organizer/events/${event.id}/attendees`}
                  className="w-full py-3 rounded-xl bg-[#0B1120] hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
                >
                  <UserCheck className="h-4 w-4" />
                  Manage Attendees & Check-In
                </Link>
              </div>
            ) : isConfirmed ? (
              <div className="space-y-3 pt-2">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="h-4 w-4" />
                    Registration Confirmed
                  </div>
                  <p className="text-xs text-emerald-800 font-semibold">
                    Ticket ID:{' '}
                    <span className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                      {event.my_ticket_id || formatTicketId(event.my_registration_id)}
                    </span>
                  </p>
                  <p className="text-xs text-emerald-700">
                    Booked on {formatDateTime(event.my_registration_date)}
                  </p>
                  {event.my_checked_in && (
                    <p className="text-xs font-semibold text-indigo-700 pt-1">
                      Checked in on {formatDateTime(event.my_check_in_time)}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => setTicketOpen(true)}
                  className="w-full py-2.5 rounded-xl bg-[#0B1120] hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
                >
                  <Ticket className="h-4 w-4 text-amber-400" />
                  View Ticket Pass
                </button>

                {event.status !== 'cancelled' && (
                  <button
                    onClick={() => setConfirmCancelOpen(true)}
                    className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold transition"
                  >
                    Cancel Registration
                  </button>
                )}
              </div>
            ) : user && user.role !== 'attendee' ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 leading-relaxed">
                Signed in as <strong>{user.role}</strong>. Event registration is available for attendee accounts.
              </div>
            ) : (
              <div className="space-y-2.5 pt-2">
                {event.my_registration_status === 'cancelled' && (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Your previous booking was cancelled. You can re-register if seats are open.
                  </p>
                )}
                <button
                  onClick={handleRegister}
                  disabled={actionBusy || isFull || event.status !== 'published'}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-sm font-bold shadow-lg shadow-amber-900/10 transition disabled:opacity-50 disabled:cursor-not-allowed"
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
