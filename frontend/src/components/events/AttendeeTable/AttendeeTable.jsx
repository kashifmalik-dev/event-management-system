import { CheckCircle2, RotateCcw, Ban } from 'lucide-react';
import StatusBadge from '../../common/StatusBadge/StatusBadge';
import { formatDateTime, formatTicketId } from '../../../utils/formatters';
import './AttendeeTable.css';

export default function AttendeeTable({ attendees, onToggleCheckIn, onCancelRegistration, busyId, eventCancelled }) {
  if (attendees.length === 0) {
    return (
      <div className="text-center py-12 px-4 text-sm text-[#5C5852] bg-white rounded-2xl border border-[#E6E2DC]">
        No attendee registrations match your current filters.
      </div>
    );
  }

  return (
    <div className="attendee-table-card">
      <div className="attendee-table-scroll">
        <table className="attendee-table w-full text-left border-collapse">
          <thead>
            <tr>
              <th>Attendee</th>
              <th>Ticket ID</th>
              <th>Registered On</th>
              <th>Status</th>
              <th>Check-In</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {attendees.map((row) => {
              const isBusy = busyId === row.registration_id;
              const isConfirmed = row.status === 'confirmed';

              return (
                <tr key={row.registration_id}>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-[#F2EFEA] text-[#1C1B18] text-xs font-bold flex items-center justify-center uppercase shrink-0">
                        {row.attendee_name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-[#1C1B18]">{row.attendee_name}</p>
                        <p className="text-xs text-[#8C877E]">{row.attendee_email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="attendee-ticket-pill">
                      {row.ticket_id || formatTicketId(row.registration_id)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5C5852] whitespace-nowrap tabular-nums">
                    {formatDateTime(row.registration_date)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3.5 px-4">
                    {row.checked_in ? (
                      <div>
                        <StatusBadge status="checked_in" />
                        <p className="text-[11px] text-[#8C877E] mt-1 tabular-nums">
                          {formatDateTime(row.check_in_time)}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-[#8C877E]">Not checked in</span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {isConfirmed && !eventCancelled && (
                        <button
                          disabled={isBusy}
                          onClick={() => onToggleCheckIn(row.registration_id, !row.checked_in)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${
                            row.checked_in
                              ? 'bg-[#F2EFEA] text-[#1C1B18] hover:bg-[#E6E2DC]'
                              : 'bg-[#1F6E52] text-white hover:bg-[#195942]'
                          }`}
                        >
                          {row.checked_in ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" /> Undo
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Check In
                            </>
                          )}
                        </button>
                      )}
                      {isConfirmed && onCancelRegistration && (
                        <button
                          disabled={isBusy}
                          onClick={() => onCancelRegistration(row)}
                          className="btn-danger-outline px-2.5 py-1.5 text-xs rounded-lg"
                          title="Cancel attendee registration"
                        >
                          <Ban className="h-3.5 w-3.5" /> Cancel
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
