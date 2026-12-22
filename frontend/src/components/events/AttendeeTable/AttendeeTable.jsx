import { CheckCircle2, RotateCcw, Ban } from 'lucide-react';
import StatusBadge from '../../common/StatusBadge/StatusBadge';
import { formatDateTime, formatTicketId } from '../../../utils/formatters';
import './AttendeeTable.css';

export default function AttendeeTable({ attendees, onToggleCheckIn, onCancelRegistration, busyId, eventCancelled }) {
  if (attendees.length === 0) {
    return (
      <div className="text-center py-14 px-6 bg-[#FAF9F6] border border-dashed border-[#141311]/40 font-mono text-xs uppercase tracking-wider text-[#78736A]">
        No attendee records match the active query.
      </div>
    );
  }

  return (
    <div className="ledger-shell">
      <div className="ledger-scroll">
        <table className="ledger-table w-full text-left border-collapse">
          <thead>
            <tr>
              <th>Attendee</th>
              <th>Ticket ID</th>
              <th>Registered On</th>
              <th>Status</th>
              <th>Check-In Log</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {attendees.map((row) => {
              const isBusy = busyId === row.registration_id;
              const isConfirmed = row.status === 'confirmed';

              return (
                <tr key={row.registration_id}>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-[#141311] text-[#FAF9F6] font-display italic text-sm font-bold flex items-center justify-center uppercase shrink-0">
                        {row.attendee_name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-[#141311] text-sm">{row.attendee_name}</p>
                        <p className="font-mono text-[10px] text-[#78736A]">{row.attendee_email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="ledger-ticket-chip">
                      {row.ticket_id || formatTicketId(row.registration_id)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-[#4A4741] whitespace-nowrap tabular-nums">
                    {formatDateTime(row.registration_date)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3.5 px-4">
                    {row.checked_in ? (
                      <div>
                        <StatusBadge status="checked_in" />
                        <p className="font-mono text-[10px] text-[#78736A] mt-1 tabular-nums">
                          {formatDateTime(row.check_in_time)}
                        </p>
                      </div>
                    ) : (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#78736A]">
                        — Pending
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {isConfirmed && !eventCancelled && (
                        <button
                          disabled={isBusy}
                          onClick={() => onToggleCheckIn(row.registration_id, !row.checked_in)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${
                            row.checked_in
                              ? 'bg-[#EFECE6] text-[#141311] border-[#141311]/35 hover:bg-[#141311] hover:text-[#FAF9F6]'
                              : 'bg-[#174E3C] text-[#FAF9F6] border-[#174E3C] hover:bg-[#141311] hover:border-[#141311]'
                          }`}
                        >
                          {row.checked_in ? (
                            <>
                              <RotateCcw className="h-3 w-3" /> Revert
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Check In
                            </>
                          )}
                        </button>
                      )}
                      {isConfirmed && onCancelRegistration && (
                        <button
                          disabled={isBusy}
                          onClick={() => onCancelRegistration(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#8B1E2E]/45 text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider transition disabled:opacity-50"
                          title="Cancel attendee registration"
                        >
                          <Ban className="h-3 w-3" /> Void
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
