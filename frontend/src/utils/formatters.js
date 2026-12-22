export const formatDate = (value) => {
  if (!value) return '—';
  const raw = typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
  const [y, m, d] = raw.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatShortDate = (value) => {
  if (!value) return { month: '—', day: '—' };
  const raw = typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
  const [y, m, d] = raw.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return {
    month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d).padStart(2, '0'),
  };
};

export const formatTime = (timeStr) => {
  if (!timeStr) return '—';
  const [hStr, mStr] = String(timeStr).split(':');
  let h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${suffix}`;
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  return typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
};

export const toTimeInputValue = (value) => {
  if (!value) return '';
  return String(value).slice(0, 5);
};

export const formatTicketId = (registrationId) => {
  if (!registrationId) return '—';
  return `EVT-${String(registrationId).padStart(5, '0')}`;
};

export const GALLERY_IMAGES = [
  { label: 'Technology', url: '/images/event-technology.jpg' },
  { label: 'Music & Qawali', url: '/images/event-music.jpg' },
  { label: 'Sports Arena', url: '/images/event-sports.jpg' },
  { label: 'Food Festival', url: '/images/event-food.jpg' },
  { label: 'Education', url: '/images/event-education.jpg' },
  { label: 'Cultural Gala', url: '/images/event-entertainment.jpg' },
  { label: 'National Pavilion', url: '/images/event-national.jpg' },
];
