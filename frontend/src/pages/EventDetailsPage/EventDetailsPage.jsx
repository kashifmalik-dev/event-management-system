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
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <LoadingSpinner label="Opening event dossier..." />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <div className="bg-[#FAF9F6] border-2 border-[#141311] shadow-[6px_6px_0_#141311] p-10">
            <AlertTriangle className="h-9 w-9 text-[#D9381E] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-[#141311]">
              {error || 'Programme not found'}
            </h2>
            <Link to="/" className="ev-btn-primary mt-6 inline-flex items-center gap-2 px-5 py-3">
              <ArrowLeft className="h-4 w-4" /> Return to Index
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
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Broadsheet Hero */}
      <section className="dossier-hero relative overflow-hidden">
        <img
          src={event.image_url || '/images/event-technology.jpg'}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.src = '/images/event-technology.jpg';
          }}
          className="dossier-hero-img absolute inset-0 w-full h-full opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141311] via-[#141311]/70 to-[#141311]/35" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FAF9F6]/75 hover:text-[#D9381E] mb-6 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Registry
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="px-2.5 py-1 bg-[#D9381E] text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
              {event.category_name}
            </span>
            <StatusBadge status={event.status} />
            {isConfirmed && <StatusBadge status="confirmed" label="Pass Issued" />}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight max-w-4xl leading-[1.04]">
            {event.title}
          </h1>

          <p className="font-mono text-xs text-[#FAF9F6]/75 mt-5 uppercase tracking-[0.12em]">
            Dossier #{String(event.id).padStart(3, '0')} · Curated by {event.organizer_name}
          </p>
        </div>
      </section>

      {/* Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Dossier Body */}
        <div className="lg:col-span-2 space-y-6">
          {/* 4-Column Metadata Ledger */}
          <div className="dossier-meta-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#141311]/18">
            <div className="p-4">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#78736A] flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[#D9381E]" /> Date
              </p>
              <p className="text-xs font-bold text-[#141311] mt-1.5">{formatDate(event.event_date)}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#78736A] flex items-center gap-1">
                <Clock className="h-3 w-3 text-[#D9381E]" /> Schedule
              </p>
              <p className="font-mono text-[11px] font-bold text-[#141311] mt-1.5 tabular-nums">
                {formatTime(event.start_time)} – {formatTime(event.end_time)}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#78736A] flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#D9381E]" /> Venue
              </p>
              <p className="text-xs font-bold text-[#141311] mt-1.5 truncate">{event.location}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#78736A]">
                Curator
              </p>
              <p className="text-xs font-bold text-[#141311] mt-1.5 truncate">{event.organizer_name}</p>
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#141311] p-6 sm:p-8">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#D9381E] pb-3 mb-4 border-b border-[#141311]/15">
              Programme Brief
            </p>
            <p className="text-[#141311]/85 text-base leading-[1.75] whitespace-pre-line">
              {event.description}
            </p>
          </div>

          <div className="bg-[#FAF9F6] border border-[#141311] p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#78736A] mb-1">
                Entry Protocol
              </p>
              <p className="text-sm font-bold text-[#141311]">{event.location}</p>
              <p className="text-xs text-[#4A4741] mt-1">
                Arrive 15 minutes early with your issued Ticket ID (<span className="font-mono">EVT-XXXXX</span>).
              </p>
            </div>
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#78736A] mb-1">
                Organizer Contact
              </p>
              <p className="text-sm font-bold text-[#141311]">{event.organizer_name}</p>
              <p className="font-mono text-xs text-[#4A4741] mt-1">{event.organizer_email}</p>
            </div>
          </div>
        </div>

        {/* Right Box-Office Stub */}
        <aside className="lg:col-span-1">
          <div className="dossier-ticket-stub sticky top-24 p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#141311]/15">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#141311]">
                Box Office
              </span>
              <span className={`font-mono text-xs font-bold uppercase ${isFull ? 'text-[#8B1E2E]' : 'text-[#174E3C]'}`}>
                {isFull ? 'Sold Out' : `${seatsLeft} Open`}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2 tabular-nums">
                <span className="font-display text-3xl font-bold text-[#141311]">
                  {registered}
                  <span className="text-lg font-normal text-[#78736A]">/{capacity}</span>
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#4A4741] flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#D9381E]" /> {fillPct}% Filled
                </span>
              </div>
              <div className="h-2 w-full bg-[#141311]/12 overflow-hidden">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${fillPct}%`,
                    backgroundColor: isFull ? '#8B1E2E' : fillPct >= 75 ? '#D9381E' : '#174E3C',
                  }}
                />
              </div>
            </div>

            {/* Action Area */}
            {isOwnerOrAdmin ? (
              <div className="space-y-3 pt-2 border-t border-dashed border-[#141311]/30">
                <div className="bg-[#EFECE6] border border-[#141311]/20 p-3.5 flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#141311] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#4A4741] leading-relaxed">
                    You manage this programme. <strong className="font-mono text-[#141311]">{event.checked_in_count || 0}/{registered}</strong> attendees checked in.
                  </p>
                </div>
                <Link
                  to={`/organizer/events/${event.id}/attendees`}
                  className="ev-btn-primary w-full py-3 flex items-center justify-center gap-2"
                >
                  <UserCheck className="h-4 w-4" />
                  Open Check-In Desk
                </Link>
              </div>
            ) : isConfirmed ? (
              <div className="space-y-3 pt-2 border-t border-dashed border-[#141311]/30">
                <div className="bg-[#174E3C]/10 border border-[#174E3C]/45 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#174E3C] font-mono text-xs font-bold uppercase tracking-wider">
                    <CheckCircle2 className="h-4 w-4" />
                    Seat Confirmed
                  </div>
                  <p className="font-mono text-sm font-bold text-[#141311] tracking-wider bg-[#FAF9F6] border border-[#141311] px-2.5 py-1 inline-block">
                    {event.my_ticket_id || formatTicketId(event.my_registration_id)}
                  </p>
                  <p className="font-mono text-[10px] text-[#4A4741]">
                    Issued {formatDateTime(event.my_registration_date)}
                  </p>
                  {event.my_checked_in && (
                    <p className="font-mono text-[10px] font-bold text-[#174E3C] pt-1">
                      ● CHECKED IN · {formatDateTime(event.my_check_in_time)}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => setTicketOpen(true)}
                  className="ev-btn-primary w-full py-3 flex items-center justify-center gap-2"
                >
                  <Ticket className="h-4 w-4 text-[#D9381E]" />
                  Open Admission Pass
                </button>

                {event.status !== 'cancelled' && (
                  <button
                    onClick={() => setConfirmCancelOpen(true)}
                    className="w-full py-2.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors"
                  >
                    Void Registration
                  </button>
                )}
              </div>
            ) : user && user.role !== 'attendee' ? (
              <div className="border-t border-dashed border-[#141311]/30 pt-3">
                <p className="font-mono text-[11px] text-[#4A4741] leading-relaxed">
                  Signed in as <strong>{user.role.toUpperCase()}</strong>. Pass reservations require an attendee account.
                </p>
              </div>
            ) : (
              <div className="space-y-3 pt-2 border-t border-dashed border-[#141311]/30">
                {event.my_registration_status === 'cancelled' && (
                  <p className="font-mono text-[10px] text-[#8C5B0B] bg-[#A97014]/12 border border-[#A97014]/45 px-3 py-2">
                    Previous pass was cancelled. Re-booking allowed while seats remain open.
                  </p>
                )}
                <button
                  onClick={handleRegister}
                  disabled={actionBusy || isFull || event.status !== 'published'}
                  className="ev-btn-accent w-full py-3.5 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {actionBusy
                    ? 'Issuing Pass...'
                    : !user
                    ? 'Sign In to Reserve →'
                    : event.status !== 'published'
                    ? 'Booking Closed'
                    : isFull
                    ? 'Sold Out'
                    : 'Reserve Seat & Get Ticket →'}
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
        title="Void Registration?"
        message={`Cancel your reservation for "${event.title}"? Your seat will immediately return to the public pool.`}
        confirmText="Void Pass"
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
