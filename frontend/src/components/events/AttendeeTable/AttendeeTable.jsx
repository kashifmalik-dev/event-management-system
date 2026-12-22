import { CheckCircle2, RotateCcw, Ban } from 'lucide-react';
import StatusBadge from '../../common/StatusBadge/StatusBadge';
import { formatDateTime, formatTicketId } from '../../../utils/formatters';
import './AttendeeTable.css';

export default function AttendeeTable({ attendees, onToggleCheckIn, onCancelRegistration, busyId, eventCancelled }) {
  if (attendees.length === 0) {
    return (
      <div className="text-center py-12 px-4 text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
        No attendee registrations match your current filters.
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="attendee-table-wrapper overflow-x-auto">
        <table className="attendee-table w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3.5 px-5">Attendee</th>
              <th className="py-3.5 px-4">Ticket ID</th>
              <th className="py-3.5 px-4">Registered On</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Check-In</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {attendees.map((row) => {
              const isBusy = busyId === row.registration_id;
              const isConfirmed = row.status === 'confirmed';

              return (
                <tr key={row.registration_id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center uppercase shrink-0">
                        {row.attendee_name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{row.attendee_name}</p>
                        <p className="text-xs text-slate-500">{row.attendee_email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-800 tracking-wide">
                      {row.ticket_id || formatTicketId(row.registration_id)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-xs whitespace-nowrap">
                    {formatDateTime(row.registration_date)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3.5 px-4">
                    {row.checked_in ? (
                      <div>
                        <StatusBadge status="checked_in" />
                        <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(row.check_in_time)}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Not checked in</span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {isConfirmed && !eventCancelled && (
                        <button
                          disabled={isBusy}
                          onClick={() => onToggleCheckIn(row.registration_id, !row.checked_in)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${
                            row.checked_in
                              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition disabled:opacity-50"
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
