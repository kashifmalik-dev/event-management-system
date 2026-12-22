import { useState } from 'react';
import { Calendar, Clock, MapPin, Copy, Check, Ticket, CheckCircle2, Users } from 'lucide-react';
import Modal from '../../common/Modal/Modal';
import StatusBadge from '../../common/StatusBadge/StatusBadge';
import { formatDate, formatTime, formatTicketId, formatDateTime } from '../../../utils/formatters';
import './TicketModal.css';

export default function TicketModal({ isOpen, onClose, ticket, attendeeName }) {
  const [copied, setCopied] = useState(false);

  if (!ticket) return null;

  const ticketId = ticket.ticket_id || formatTicketId(ticket.registration_id);
  const isCheckedIn = Boolean(ticket.checked_in);
  const isConfirmed = (ticket.registration_status || ticket.status) === 'confirmed';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard is blocked
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Your Event Ticket"
      subtitle="Show this Ticket ID to the organizer at the check-in desk."
      maxWidth="max-w-md"
    >
      <div className="ticket-pass-shell rounded-2xl shadow-xl">
        {/* Top Cover Image */}
        <div className="relative h-36 w-full overflow-hidden">
          <img
            src={ticket.image_url || '/images/event-technology.jpg'}
            alt={ticket.title}
            onError={(e) => {
              e.currentTarget.src = '/images/event-technology.jpg';
            }}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-[#0b1120]/40 to-transparent" />
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[11px] font-semibold border border-white/15">
              {ticket.category_name || 'Event Pass'}
            </span>
            <StatusBadge
              status={isCheckedIn ? 'checked_in' : isConfirmed ? 'confirmed' : 'cancelled'}
            />
          </div>
          <h3 className="absolute bottom-3 left-5 right-5 text-lg font-extrabold font-display text-white leading-snug line-clamp-2">
            {ticket.title}
          </h3>
        </div>

        {/* Event Details */}
        <div className="px-6 py-5 space-y-3 text-xs text-slate-300">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="font-medium text-white">{formatDate(ticket.event_date)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              {formatTime(ticket.start_time)}
              {ticket.end_time ? ` – ${formatTime(ticket.end_time)}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="truncate">{ticket.location}</span>
          </div>
          {ticket.capacity && (
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-amber-400 shrink-0" />
              <span>
                Event Capacity: {ticket.registered_count ?? '—'} / {ticket.capacity} seats
              </span>
            </div>
          )}
        </div>

        {/* Perforated Divider + Big Ticket ID */}
        <div className="ticket-perforation mx-6 pt-5 pb-6 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 uppercase tracking-wider font-semibold">Attendee</span>
            <span className="text-white font-semibold truncate max-w-[60%]">
              {attendeeName || ticket.attendee_name || 'Guest'}
            </span>
          </div>

          <div className="ticket-id-box rounded-xl px-4 py-3.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300/90 flex items-center justify-center gap-1.5">
              <Ticket className="h-3.5 w-3.5" />
              Check-In Ticket ID
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold font-display text-white mt-1 select-all">
              {ticketId}
            </p>
          </div>

          {isCheckedIn && ticket.check_in_time && (
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Checked in {formatDateTime(ticket.check_in_time)}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="w-full py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Ticket ID Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Ticket ID
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
