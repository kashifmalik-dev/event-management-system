import { useState } from 'react';
import { Calendar, Clock, MapPin, Copy, Check, CheckCircle2, Users } from 'lucide-react';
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
      // clipboard unavailable
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Event Ticket"
      subtitle="Share this Ticket ID with the organizer at the check-in desk."
      maxWidth="max-w-md"
    >
      <div className="ticket-card">
        {/* Top Photo */}
        <div className="relative h-40 w-full overflow-hidden bg-[#1C1B18]">
          <img
            src={ticket.image_url || '/images/event-technology.jpg'}
            alt={ticket.title}
            onError={(e) => {
              e.currentTarget.src = '/images/event-technology.jpg';
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1B18]/80 via-[#1C1B18]/20 to-transparent" />
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#1C1B18] text-[11px] font-semibold">
              {ticket.category_name || 'Event'}
            </span>
            <StatusBadge
              status={isCheckedIn ? 'checked_in' : isConfirmed ? 'confirmed' : 'cancelled'}
            />
          </div>
          <h3 className="absolute bottom-3.5 left-5 right-5 font-display text-xl font-bold text-white leading-snug line-clamp-2">
            {ticket.title}
          </h3>
        </div>

        {/* Event Info */}
        <div className="px-5 py-4 space-y-2.5 text-sm text-[#5C5852]">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-[#B84A32] shrink-0" />
            <span className="font-medium text-[#1C1B18]">{formatDate(ticket.event_date)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-[#B84A32] shrink-0" />
            <span>
              {formatTime(ticket.start_time)}
              {ticket.end_time ? ` – ${formatTime(ticket.end_time)}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-[#B84A32] shrink-0" />
            <span className="truncate">{ticket.location}</span>
          </div>
          {ticket.capacity && (
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[#B84A32] shrink-0" />
              <span className="tabular-nums">
                Capacity: {ticket.registered_count ?? '—'} of {ticket.capacity} seats
              </span>
            </div>
          )}
        </div>

        {/* Tear-off Ticket ID Section */}
        <div className="ticket-tear-divider px-5 py-5 space-y-4 bg-[#FCFBF9]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8C877E] font-medium">Attendee</span>
            <span className="text-[#1C1B18] font-semibold truncate max-w-[65%]">
              {attendeeName || ticket.attendee_name || 'Guest'}
            </span>
          </div>

          <div className="ticket-code-panel px-4 py-4 text-center">
            <p className="text-[11px] font-semibold text-[#8C877E] uppercase tracking-wider">
              Ticket ID
            </p>
            <p className="ticket-code-text text-2xl sm:text-3xl font-bold text-[#1C1B18] mt-1 select-all">
              {ticketId}
            </p>
          </div>

          {isCheckedIn && ticket.check_in_time && (
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1F6E52] bg-[#EDF6F2] border border-[#CDE6DA] rounded-lg py-2 px-3">
              <CheckCircle2 className="h-4 w-4" />
              Checked in on {formatDateTime(ticket.check_in_time)}
            </div>
          )}

          <button type="button" onClick={handleCopy} className="btn-primary w-full py-2.5">
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" />
                Copied Ticket ID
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
