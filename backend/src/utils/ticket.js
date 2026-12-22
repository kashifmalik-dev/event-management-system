/**
 * Formats a numeric registration ID into a clean human-readable Ticket ID.
 * Uses the existing registrations.id column — no extra database column required.
 * Example: 12 -> "EVT-00012"
 */
export const formatTicketId = (registrationId) => {
  if (!registrationId) return null;
  return `EVT-${String(registrationId).padStart(5, '0')}`;
};

/**
 * Parses a Ticket ID like "EVT-00012", "evt-12", or "12" into a positive integer ID.
 * Returns null if the format is invalid.
 */
export const parseTicketId = (raw) => {
  if (raw === undefined || raw === null) return null;
  const cleaned = String(raw).trim().toUpperCase();
  const match = cleaned.match(/^(?:EVT-?)?(\d+)$/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
};
