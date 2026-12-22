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
  const [result, setResult] = useState(null); // { tone: 'success'|'warn'|'error', title, detail, ticket }

  // Inline Seat Capacity Upgrade state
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
        title: `Verified & Checked In — ${data.ticket.ticket_id}`,
        detail: `${data.ticket.attendee_name} (${data.ticket.attendee_email}) · ${data.ticket.event_title}`,
        ticket: data.ticket,
        stats: data.stats,
      });
      setTicketInput('');
      toast.success(data.message);
      onCheckedIn?.(data);
    } catch (err) {
      const resData = err.response?.data;
      if (resData?.alreadyCheckedIn) {
        setResult({
          tone: 'warn',
          title: `Already Checked In — ${resData.ticket.ticket_id}`,
          detail: `${resData.ticket.attendee_name} checked in on ${formatDateTime(
            resData.ticket.check_in_time
          )}.`,
          ticket: resData.ticket,
        });
      } else {
        setResult({
          tone: 'error',
          title: 'Ticket Verification Failed',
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
    success: 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100',
    warn: 'bg-amber-500/15 border-amber-400/50 text-amber-100',
    error: 'bg-rose-500/15 border-rose-400/50 text-rose-100',
  };

  const ResultIcon =
    result?.tone === 'success'
      ? CheckCircle2
      : result?.tone === 'warn'
      ? AlertTriangle
      : XCircle;

  return (
    <div className="space-y-4">
      {/* Main Ticket Verification Desk */}
      <div className="checkin-desk-card rounded-2xl p-6 text-white shadow-lg border border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <Ticket className="h-3.5 w-3.5" />
              Ticket ID Check-In Desk
            </p>
            <h2 className="text-xl font-extrabold font-display mt-1">
              Verify & Check In Attendee
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Enter the attendee’s Ticket ID (for example <span className="font-mono text-amber-300">EVT-00012</span>) to verify and mark arrival instantly.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {!lockedEventId && events.length > 0 && (
            <div className="md:col-span-4">
              <select
                value={chosenEventId}
                onChange={(e) => setChosenEventId(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-amber-400"
              >
                <option value="all" className="text-slate-900">
                  Any of my events
                </option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id} className="text-slate-900">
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
              placeholder="Enter Ticket ID (e.g., EVT-00012)"
              className="checkin-ticket-input w-full px-4 py-3 rounded-xl bg-white text-slate-950 placeholder-slate-400 text-sm font-bold uppercase focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className={!lockedEventId && events.length > 0 ? 'md:col-span-3' : 'md:col-span-4'}>
            <button
              type="submit"
              disabled={checking || !ticketInput.trim()}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {checking ? 'Verifying...' : 'Verify & Check In'}
              {!checking && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </form>

        {result && (
          <div
            className={`checkin-result-pop mt-4 rounded-xl border p-4 flex items-start gap-3 ${resultStyles[result.tone]}`}
          >
            <ResultIcon className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-bold">{result.title}</p>
              <p className="text-xs opacity-90 mt-0.5">{result.detail}</p>
            </div>
          </div>
        )}
      </div>

      {/* Inline Seat Capacity Upgrade Bar */}
      {activeEvent && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Armchair className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Seat Capacity — {activeEvent.title}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Current capacity: <strong>{activeEvent.capacity}</strong> seats · Need extra seats for requested attendees? Upgrade instantly.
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
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> {delta} Seats
              </button>
            ))}

            <form onSubmit={handleSeatUpgrade} className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={seatInput}
                onChange={(e) => setSeatInput(e.target.value)}
                placeholder="Custom total"
                className="w-28 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <button
                type="submit"
                disabled={upgrading || !seatInput}
                className="px-3.5 py-2 rounded-xl bg-[#0B1120] hover:bg-slate-800 text-white text-xs font-bold transition disabled:opacity-50"
              >
                Update
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
