import { useState } from 'react';
import {
  Ticket,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Armchair,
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
        title: `Checked in — ${data.ticket.ticket_id}`,
        detail: `${data.ticket.attendee_name} (${data.ticket.attendee_email}) for ${data.ticket.event_title}.`,
      });
      setTicketInput('');
      toast.success(data.message);
      onCheckedIn?.(data);
    } catch (err) {
      const resData = err.response?.data;
      if (resData?.alreadyCheckedIn) {
        setResult({
          tone: 'warn',
          title: `Already checked in — ${resData.ticket.ticket_id}`,
          detail: `${resData.ticket.attendee_name} was checked in on ${formatDateTime(
            resData.ticket.check_in_time
          )}.`,
        });
      } else {
        setResult({
          tone: 'error',
          title: 'Ticket not accepted',
          detail: err.userMessage || 'Invalid or cancelled ticket ID.',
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
    success: 'bg-[#EDF6F2] border-[#CDE6DA] text-[#1F6E52]',
    warn: 'bg-[#FBF4E6] border-[#EDD9B3] text-[#8F5A12]',
    error: 'bg-[#FAEEF0] border-[#EBC9CE] text-[#9B2C3B]',
  };

  const ResultIcon =
    result?.tone === 'success'
      ? CheckCircle2
      : result?.tone === 'warn'
      ? AlertTriangle
      : XCircle;

  return (
    <div className="space-y-4">
      <div className="checkin-card">
        <div className="flex items-start gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-[#FBF1EE] text-[#B84A32] flex items-center justify-center shrink-0">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1C1B18]">
              Check In by Ticket ID
            </h2>
            <p className="text-sm text-[#5C5852] mt-0.5">
              Type an attendee’s Ticket ID (like <span className="font-mono font-semibold text-[#1C1B18]">EVT-00012</span>) to verify and record their arrival.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {!lockedEventId && events.length > 0 && (
            <div className="md:col-span-4">
              <select
                value={chosenEventId}
                onChange={(e) => setChosenEventId(e.target.value)}
                className="field-input w-full px-3.5 py-2.5"
              >
                <option value="all">Any of my events</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.registered_count}/{ev.capacity})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={!lockedEventId && events.length > 0 ? 'md:col-span-5' : 'md:col-span-9'}>
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
              placeholder="Enter Ticket ID (e.g., EVT-00012)"
              className="field-input checkin-code-input w-full px-4 py-2.5 font-semibold uppercase"
            />
          </div>

          <div className={!lockedEventId && events.length > 0 ? 'md:col-span-3' : 'md:col-span-3'}>
            <button
              type="submit"
              disabled={checking || !ticketInput.trim()}
              className="btn-accent w-full py-2.5 px-4"
            >
              {checking ? 'Verifying...' : 'Verify & Check In'}
            </button>
          </div>
        </form>

        {result && (
          <div className={`checkin-feedback mt-4 rounded-xl border p-3.5 flex items-start gap-2.5 ${resultStyles[result.tone]}`}>
            <ResultIcon className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">{result.title}</p>
              <p className="text-xs opacity-90 mt-0.5">{result.detail}</p>
            </div>
          </div>
        )}
      </div>

      {activeEvent && (
        <div className="capacity-bar-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-white border border-[#E3DED6] text-[#1F6E52] flex items-center justify-center shrink-0">
              <Armchair className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1C1B18]">
                Seat Capacity — {activeEvent.title}
              </p>
              <p className="text-xs text-[#5C5852] mt-0.5">
                Currently <strong className="tabular-nums text-[#1C1B18]">{activeEvent.capacity}</strong> seats. Upgrade instantly when more guests request spots.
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
                className="btn-secondary px-3 py-2 text-xs"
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
                className="field-input w-28 px-3 py-2 text-xs tabular-nums"
              />
              <button
                type="submit"
                disabled={upgrading || !seatInput}
                className="btn-primary px-3.5 py-2 text-xs"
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
