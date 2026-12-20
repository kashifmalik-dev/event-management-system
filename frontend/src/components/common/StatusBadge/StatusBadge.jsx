import './StatusBadge.css';

const VARIANT_MAP = {
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  checked_in: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  draft: 'bg-amber-50 text-amber-700 border-amber-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  inactive: 'bg-rose-50 text-rose-700 border-rose-200',
  blocked: 'bg-rose-50 text-rose-700 border-rose-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
  admin: 'bg-purple-50 text-purple-700 border-purple-200',
  organizer: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  attendee: 'bg-sky-50 text-sky-700 border-sky-200',
};

const LABEL_MAP = {
  checked_in: 'Checked In',
  pending: 'Pending Approval',
  inactive: 'Blocked / Inactive',
};

export default function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toLowerCase();
  const style = VARIANT_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || LABEL_MAP[key] || (key ? key.charAt(0).toUpperCase() + key.slice(1) : '—');

  return (
    <span
      className={`status-badge inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style} ${className}`}
    >
      {text}
    </span>
  );
}
