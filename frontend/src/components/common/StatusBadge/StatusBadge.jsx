import './StatusBadge.css';

const VARIANT_MAP = {
  published: 'status-badge--sage',
  confirmed: 'status-badge--sage',
  active: 'status-badge--sage',
  checked_in: 'status-badge--charcoal',
  draft: 'status-badge--bronze',
  pending: 'status-badge--bronze',
  cancelled: 'status-badge--wine',
  inactive: 'status-badge--wine',
  blocked: 'status-badge--wine',
  completed: 'status-badge--neutral',
  admin: 'status-badge--terracotta',
  organizer: 'status-badge--charcoal',
  attendee: 'status-badge--sage',
};

const LABEL_MAP = {
  checked_in: 'Checked In',
  pending: 'Pending Approval',
  inactive: 'Blocked',
};

export default function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toLowerCase();
  const style = VARIANT_MAP[key] || 'status-badge--neutral';
  const text =
    label ||
    LABEL_MAP[key] ||
    (key ? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—');

  return (
    <span className={`status-badge ${style} ${className}`}>
      <span className="status-badge-dot" />
      {text}
    </span>
  );
}
