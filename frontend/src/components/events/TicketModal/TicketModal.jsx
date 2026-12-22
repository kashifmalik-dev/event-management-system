import { useState } from 'react';
import { Calendar, Clock, MapPin, Copy, Check, Ticket, Users } from 'lucide-react';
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
      title="Admission Pass"
      subtitle="PRESENT TICKET ID AT BOX-OFFICE CHECK-IN"
      maxWidth="max-w-md"
    >
      <div className="boarding-pass">
        {/* Masthead Strip */}
        <div className="px-5 py-2.5 bg-[#D9381E] text-[#FAF9F6] flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
          <span>EVENTRA // PASS</span>
          <span>{ticket.category_name || 'ADMISSION'}</span>
        </div>

        {/* Cover Image */}
        <div className="relative h-36 w-full overflow-hidden border-b-2 border-[#141311] bg-[#141311]">
          <img
            src={ticket.image_url || '/images/event-technology.jpg'}
            alt={ticket.title}
            onError={(e) => {
              e.currentTarget.src = '/images/event-technology.jpg';
            }}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141311]/90 via-[#141311]/25 to-transparent" />
          <div className="absolute top-3 right-3">
            <StatusBadge
              status={isCheckedIn ? 'checked_in' : isConfirmed ? 'confirmed' : 'cancelled'}
            />
          </div>
          <h3 className="absolute bottom-3 left-5 right-5 font-display text-xl font-bold text-[#FAF9F6] leading-tight line-clamp-2">
            {ticket.title}
          </h3>
        </div>

        {/* Metadata Ledger */}
        <div className="grid grid-cols-2 divide-x divide-[#141311]/15 border-b border-[#141311]/15">
          <div className="p-4">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#78736A] flex items-center gap-1">
              <Calendar className="h-3 w-3 text-[#D9381E]" /> Date
            </p>
            <p className="text-xs font-bold text-[#141311] mt-1">{formatDate(ticket.event_date)}</p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#78736A] flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#D9381E]" /> Doors
            </p>
            <p className="text-xs font-bold text-[#141311] mt-1 font-mono tabular-nums">
              {formatTime(ticket.start_time)}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 space-y-2 text-xs text-[#4A4741]">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-[#D9381E] shrink-0" />
            <span className="font-semibold text-[#141311] truncate">{ticket.location}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#141311]/10">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#78736A]">
              Holder
            </span>
            <span className="font-bold text-[#141311] truncate">
              {attendeeName || ticket.attendee_name || 'Guest'}
            </span>
          </div>
          {ticket.capacity && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#78736A] flex items-center gap-1">
                <Users className="h-3 w-3" /> Capacity
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#141311] tabular-nums">
                {ticket.registered_count ?? '—'} / {ticket.capacity}
              </span>
            </div>
          )}
        </div>

        {/* Perforated Tear-Off Carbon Stub */}
        <div className="boarding-pass-stub px-6 py-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#D9381E] flex items-center gap-1.5">
              <Ticket className="h-3.5 w-3.5" />
              Check-In Code
            </span>
            {isCheckedIn && (
              <span className="boarding-verified-stamp">Verified</span>
            )}
          </div>

          <div className="boarding-pass-id px-4 py-3 text-center">
            <p className="text-2xl sm:text-3xl font-bold text-[#FAF9F6] select-all">
              {ticketId}
            </p>
          </div>

          <div className="boarding-pass-barcode" aria-hidden="true" />

          {isCheckedIn && ticket.check_in_time && (
            <p className="font-mono text-[10px] text-emerald-300 text-center tabular-nums">
              Admitted · {formatDateTime(ticket.check_in_time)}
            </p>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="w-full py-2.5 bg-[#FAF9F6] text-[#141311] hover:bg-[#D9381E] hover:text-[#FAF9F6] font-mono text-[11px] font-bold uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied to Clipboard
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Ticket ID
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
