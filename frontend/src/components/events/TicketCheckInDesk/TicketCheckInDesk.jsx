import { useState } from 'react';
import {
  Ticket,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Armchair,
  ArrowRight,
} from 'lucide-react';
import api from '../../../api/client';
import { useToast } from '../../../context/ToastContext';
import { formatDateTime } from '../../../utils/formatters';
import './TicketCheckInDesk.css';

export default function TicketCheckInDesk({
  events = [],
  lockedEventId = null,
  selectedEvent = null,
  onCheckedIn,
  onSeatsUpdated,
}) {
  const toast = useToast();
  const [ticketInput, setTicketInput] = useState('');
  const [chosenEventId, setChosenEventId] = useState(lockedEventId ? String(lockedEventId) : 'all');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);

  const activeEvent =
    selectedEvent ||
    events.find((e) => String(e.id) === String(lockedEventId || chosenEventId)) ||
    null;
  const [seatInput, setSeatInput] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    const cleaned = ticketInput.trim();
    if (!cleaned) return;

    setChecking(true);
    setResult(null);
    try {
      const payload = { ticket_id: cleaned };
      const targetEventId = lockedEventId || (chosenEventId !== 'all' ? Number(chosenEventId) : null);
      if (targetEventId) payload.event_id = targetEventId;

      const { data } = await api.post('/registrations/check-in-by-ticket', payload);
      setResult({
        tone: 'success',
        title: `VERIFIED & ADMITTED — ${data.ticket.ticket_id}`,
        detail: `${data.ticket.attendee_name} (${data.ticket.attendee_email}) · ${data.ticket.event_title}`,
      });
      setTicketInput('');
      toast.success(data.message);
      onCheckedIn?.(data);
    } catch (err) {
      const resData = err.response?.data;
      if (resData?.alreadyCheckedIn) {
        setResult({
          tone: 'warn',
          title: `DUPLICATE ENTRY — ${resData.ticket.ticket_id}`,
          detail: `${resData.ticket.attendee_name} was already checked in on ${formatDateTime(
            resData.ticket.check_in_time
          )}.`,
        });
      } else {
        setResult({
          tone: 'error',
          title: 'VERIFICATION REJECTED',
          detail: err.userMessage || 'Invalid or cancelled ticket.',
        });
      }
    } finally {
      setChecking(false);
    }
  };

  const handleSeatUpgrade = async (e) => {
    e.preventDefault();
    if (!activeEvent) return;
    const nextCap = Number(seatInput);
    if (!Number.isInteger(nextCap) || nextCap < 1) {
      toast.error('Enter a valid positive seat number.');
      return;
    }

    setUpgrading(true);
    try {
      const { data } = await api.patch(`/events/${activeEvent.id}/capacity`, { capacity: nextCap });
      toast.success(data.message);
      setSeatInput('');
      onSeatsUpdated?.(data.event);
    } catch (err) {
      toast.error(err.userMessage || 'Could not update seat capacity.');
    } finally {
      setUpgrading(false);
    }
  };

  const quickAddSeats = async (delta) => {
    if (!activeEvent) return;
    const nextCap = Number(activeEvent.capacity) + delta;
    setUpgrading(true);
    try {
      const { data } = await api.patch(`/events/${activeEvent.id}/capacity`, { capacity: nextCap });
      toast.success(data.message);
      onSeatsUpdated?.(data.event);
    } catch (err) {
      toast.error(err.userMessage || 'Could not upgrade seats.');
    } finally {
      setUpgrading(false);
    }
  };

  const resultStyles = {
    success: 'bg-[#174E3C]/35 border-[#4ADE80] text-emerald-100',
    warn: 'bg-[#A97014]/25 border-amber-400 text-amber-100',
    error: 'bg-[#D9381E]/25 border-[#D9381E] text-rose-100',
  };

  const ResultIcon =
    result?.tone === 'success'
      ? CheckCircle2
      : result?.tone === 'warn'
      ? AlertTriangle
      : XCircle;

  return (
    <div className="space-y-4">
      {/* Carbon Gate Verification Terminal */}
      <div className="gate-console p-6 text-[#FAF9F6]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#FAF9F6]/15">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#D9381E] flex items-center gap-2">
              <Ticket className="h-3.5 w-3.5" />
              Gate Terminal // Ticket ID Verification
            </p>
            <h2 className="font-display text-2xl font-bold mt-1 tracking-tight">
              Verify & Admit Attendee
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300 border border-emerald-400/40 px-2.5 py-1">
            <span className="gate-live-led" /> Desk Online
          </span>
        </div>

        <form onSubmit={handleVerify} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {!lockedEventId && events.length > 0 && (
            <div className="md:col-span-4">
              <select
                value={chosenEventId}
                onChange={(e) => setChosenEventId(e.target.value)}
                className="w-full px-3.5 py-3.5 bg-[#FAF9F6]/10 border border-[#FAF9F6]/25 text-[#FAF9F6] font-mono text-xs uppercase tracking-wider focus:outline-none focus:border-[#D9381E]"
              >
                <option value="all" className="text-[#141311]">
                  All My Events
                </option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id} className="text-[#141311]">
                    {ev.title} ({ev.registered_count}/{ev.capacity})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={!lockedEventId && events.length > 0 ? 'md:col-span-5' : 'md:col-span-8'}>
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
              placeholder="EVT-00012"
              className="gate-ticket-field w-full px-4 py-3 text-base font-bold uppercase placeholder-[#78736A]"
            />
          </div>

          <div className={!lockedEventId && events.length > 0 ? 'md:col-span-3' : 'md:col-span-4'}>
            <button
              type="submit"
              disabled={checking || !ticketInput.trim()}
              className="w-full h-full py-3.5 px-4 bg-[#D9381E] hover:bg-[#FAF9F6] hover:text-[#141311] text-[#FAF9F6] border border-[#D9381E] font-mono text-xs font-bold uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-colors disabled:opacity-45"
            >
              {checking ? 'Checking...' : 'Verify Pass'}
              {!checking && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </form>

        <p className="font-mono text-[10px] text-[#FAF9F6]/50 mt-3 tracking-wider">
          TIP: ACCEPTS FULL ID (<span className="text-[#FAF9F6]/80">EVT-00012</span>) OR NUMERIC (<span className="text-[#FAF9F6]/80">12</span>). DUPLICATE ENTRIES ARE AUTOMATICALLY BLOCKED.
        </p>

        {result && (
          <div className={`gate-receipt mt-4 p-4 flex items-start gap-3 ${resultStyles[result.tone]}`}>
            <ResultIcon className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold tracking-[0.08em]">{result.title}</p>
              <p className="text-xs opacity-90 mt-1">{result.detail}</p>
            </div>
          </div>
        )}
      </div>

      {/* Seat Capacity Upgrade Rail */}
      {activeEvent && (
        <div className="seat-upgrade-rail p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 bg-[#174E3C] text-[#FAF9F6] flex items-center justify-center shrink-0">
              <Armchair className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#174E3C]">
                Capacity Override // {activeEvent.title}
              </p>
              <p className="text-sm text-[#141311] font-medium mt-0.5">
                Current limit:{' '}
                <strong className="font-mono tabular-nums text-base">{activeEvent.capacity}</strong>{' '}
                seats — expand immediately when attendees request more spots.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[10, 25].map((delta) => (
              <button
                key={delta}
                type="button"
                disabled={upgrading}
                onClick={() => quickAddSeats(delta)}
                className="ev-btn-ghost px-3 py-2 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> {delta}
              </button>
            ))}

            <form onSubmit={handleSeatUpgrade} className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={seatInput}
                onChange={(e) => setSeatInput(e.target.value)}
                placeholder="New total"
                className="ev-input w-28 px-3 py-2 text-xs font-mono font-bold tabular-nums"
              />
              <button
                type="submit"
                disabled={upgrading || !seatInput}
                className="ev-btn-primary px-3.5 py-2 disabled:opacity-45"
              >
                Set
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
