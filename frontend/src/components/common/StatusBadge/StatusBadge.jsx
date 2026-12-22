import './StatusBadge.css';

const VARIANT_MAP = {
  published: 'status-stamp--spruce',
  confirmed: 'status-stamp--spruce',
  active: 'status-stamp--spruce',
  checked_in: 'status-stamp--carbon',
  draft: 'status-stamp--ochre',
  pending: 'status-stamp--ochre',
  cancelled: 'status-stamp--oxblood',
  inactive: 'status-stamp--oxblood',
  blocked: 'status-stamp--oxblood',
  completed: 'status-stamp--neutral',
  admin: 'status-stamp--vermilion',
  organizer: 'status-stamp--carbon',
  attendee: 'status-stamp--spruce',
};

const LABEL_MAP = {
  checked_in: 'Checked In',
  pending: 'Awaiting Review',
  inactive: 'Blocked',
};

export default function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toLowerCase();
  const style = VARIANT_MAP[key] || 'status-stamp--neutral';
  const text = label || LABEL_MAP[key] || (key ? key.replace(/_/g, ' ') : '—');

  return (
    <span className={`status-stamp ${style} ${className}`}>
      <span className="status-stamp-dot" />
      {text}
    </span>
  );
}
