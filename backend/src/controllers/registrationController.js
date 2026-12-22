import { query, withTransaction } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { formatTicketId, parseTicketId } from '../utils/ticket.js';

export const registerForEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const result = await withTransaction(async (client) => {
      // Lock the event row to prevent overbooking under concurrent requests
      const eventRes = await client.query(
        `SELECT id, organizer_id, title, event_date, capacity, status
         FROM events
         WHERE id = $1
         FOR UPDATE`,
        [eventId]
      );

      if (eventRes.rows.length === 0) {
        throw new AppError('Event not found.', 404);
      }

      const event = eventRes.rows[0];

      if (event.status !== 'published') {
        throw new AppError('Registration is open only for published events.', 400);
      }

      // Check existing registration row (UNIQUE(attendee_id, event_id))
      const existingRes = await client.query(
        `SELECT id, status, checked_in, check_in_time
         FROM registrations
         WHERE attendee_id = $1 AND event_id = $2`,
        [req.user.id, eventId]
      );

      if (existingRes.rows.length > 0 && existingRes.rows[0].status === 'confirmed') {
        throw new AppError('You are already registered for this event.', 409);
      }

      // Check remaining capacity
      const countRes = await client.query(
        `SELECT COUNT(*)::int AS confirmed_count
         FROM registrations
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId]
      );
      if (countRes.rows[0].confirmed_count >= event.capacity) {
        throw new AppError('This event has reached its maximum capacity.', 409);
      }

      let registration;
      if (existingRes.rows.length > 0) {
        // Re-confirm previously cancelled registration
        const reRes = await client.query(
          `UPDATE registrations
           SET status = 'confirmed',
               registration_date = CURRENT_TIMESTAMP,
               checked_in = FALSE,
               check_in_time = NULL
           WHERE id = $1
           RETURNING *`,
          [existingRes.rows[0].id]
        );
        registration = reRes.rows[0];
      } else {
        const insRes = await client.query(
          `INSERT INTO registrations (attendee_id, event_id, status)
           VALUES ($1, $2, 'confirmed')
           RETURNING *`,
          [req.user.id, eventId]
        );
        registration = insRes.rows[0];
      }

      const ticketId = formatTicketId(registration.id);

      // Notify attendee with their Ticket ID
      await client.query(
        `INSERT INTO notifications (user_id, title, message)
         VALUES ($1, $2, $3)`,
        [
          req.user.id,
          'Registration Confirmed',
          `Your seat for "${event.title}" is confirmed! Ticket ID: ${ticketId}. Show this ID at check-in.`,
        ]
      );

      // Notify organizer
      await client.query(
        `INSERT INTO notifications (user_id, title, message)
         VALUES ($1, $2, $3)`,
        [
          event.organizer_id,
          'New Attendee Registered',
          `${req.user.name} registered for "${event.title}" (Ticket ${ticketId}).`,
        ]
      );

      return { registration: { ...registration, ticket_id: ticketId }, ticketId, eventTitle: event.title };
    });

    res.status(201).json({
      success: true,
      message: `Registered for "${result.eventTitle}"! Your Ticket ID is ${result.ticketId}.`,
      ticket_id: result.ticketId,
      registration: result.registration,
    });
  } catch (err) {
    next(err);
  }
};

export const cancelRegistration = async (req, res, next) => {
  try {
    const registrationId = Number(req.params.id);
    if (!Number.isInteger(registrationId) || registrationId <= 0) {
      throw new AppError('Invalid registration ID.', 400);
    }

    const updated = await withTransaction(async (client) => {
      const regRes = await client.query(
        `SELECT r.*, e.organizer_id, e.title AS event_title, u.name AS attendee_name
         FROM registrations r
         JOIN events e ON e.id = r.event_id
         JOIN users u ON u.id = r.attendee_id
         WHERE r.id = $1
         FOR UPDATE OF r`,
        [registrationId]
      );

      if (regRes.rows.length === 0) {
        throw new AppError('Registration not found.', 404);
      }

      const reg = regRes.rows[0];
      const isAttendeeOwner = req.user.id === reg.attendee_id;
      const isOrganizerOwner = req.user.role === 'organizer' && req.user.id === reg.organizer_id;
      const isAdmin = req.user.role === 'admin';

      if (!isAttendeeOwner && !isOrganizerOwner && !isAdmin) {
        throw new AppError('You do not have permission to cancel this registration.', 403);
      }

      if (reg.status === 'cancelled') {
        throw new AppError('Registration is already cancelled.', 400);
      }

      // Reset check-in fields to satisfy valid_checkin constraint
      const updRes = await client.query(
        `UPDATE registrations
         SET status = 'cancelled',
             checked_in = FALSE,
             check_in_time = NULL
         WHERE id = $1
         RETURNING *`,
        [registrationId]
      );

      if (isAttendeeOwner) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message)
           VALUES ($1, $2, $3)`,
          [
            reg.organizer_id,
            'Registration Cancelled',
            `${reg.attendee_name} cancelled their registration for "${reg.event_title}".`,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO notifications (user_id, title, message)
           VALUES ($1, $2, $3)`,
          [
            reg.attendee_id,
            'Booking Cancelled by Organizer',
            `Your registration for "${reg.event_title}" has been cancelled.`,
          ]
        );
      }

      return updRes.rows[0];
    });

    res.json({
      success: true,
      message: 'Registration cancelled successfully.',
      registration: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const getMyRegistrations = async (req, res, next) => {
  try {
    const { filter = 'all' } = req.query;
    const params = [req.user.id];
    const conditions = ['r.attendee_id = $1'];

    if (filter === 'upcoming') {
      conditions.push(`r.status = 'confirmed' AND e.event_date >= CURRENT_DATE AND e.status != 'cancelled'`);
    } else if (filter === 'previous') {
      conditions.push(`r.status = 'confirmed' AND (e.event_date < CURRENT_DATE OR e.status = 'completed')`);
    } else if (filter === 'cancelled') {
      conditions.push(`(r.status = 'cancelled' OR e.status = 'cancelled')`);
    }

    const { rows } = await query(
      `SELECT
         r.id AS registration_id,
         r.status AS registration_status,
         r.registration_date,
         r.checked_in,
         r.check_in_time,
         e.id AS event_id,
         e.title,
         e.description,
         e.location,
         e.event_date,
         e.start_time,
         e.end_time,
         e.capacity,
         e.image_url,
         e.status AS event_status,
         c.name AS category_name,
         u.name AS organizer_name,
         (SELECT COUNT(*)::int FROM registrations r2 WHERE r2.event_id = e.id AND r2.status = 'confirmed') AS registered_count
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       JOIN categories c ON c.id = e.category_id
       JOIN users u ON u.id = e.organizer_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.event_date ASC, e.start_time ASC`,
      params
    );

    res.json({
      success: true,
      count: rows.length,
      registrations: rows.map((r) => ({ ...r, ticket_id: formatTicketId(r.registration_id) })),
    });
  } catch (err) {
    next(err);
  }
};

export const getEventAttendees = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const eventRes = await query(
      `SELECT e.id, e.organizer_id, e.title, e.event_date, e.start_time, e.end_time, e.location, e.capacity, e.status, c.name AS category_name
       FROM events e
       JOIN categories c ON c.id = e.category_id
       WHERE e.id = $1`,
      [eventId]
    );

    if (eventRes.rows.length === 0) {
      throw new AppError('Event not found.', 404);
    }

    const event = eventRes.rows[0];
    if (req.user.role !== 'admin' && event.organizer_id !== req.user.id) {
      throw new AppError('You do not have permission to view attendees for this event.', 403);
    }

    const { search, status, checkedIn } = req.query;
    const params = [eventId];
    const conditions = ['r.event_id = $1'];

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
    }
    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`r.status = $${params.length}`);
    }
    if (checkedIn === 'true') {
      conditions.push('r.checked_in = TRUE');
    } else if (checkedIn === 'false') {
      conditions.push('r.checked_in = FALSE');
    }

    const { rows } = await query(
      `SELECT
         r.id AS registration_id,
         r.attendee_id,
         r.event_id,
         r.status,
         r.registration_date,
         r.checked_in,
         r.check_in_time,
         u.name AS attendee_name,
         u.email AS attendee_email,
         u.is_active AS attendee_active
       FROM registrations r
       JOIN users u ON u.id = r.attendee_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY r.registration_date DESC`,
      params
    );

    const statsRes = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_count,
         COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_count,
         COUNT(*) FILTER (WHERE status = 'confirmed' AND checked_in = TRUE)::int AS checked_in_count
       FROM registrations
       WHERE event_id = $1`,
      [eventId]
    );

    res.json({
      success: true,
      event,
      stats: {
        ...statsRes.rows[0],
        capacity: event.capacity,
        available_seats: Math.max(event.capacity - statsRes.rows[0].confirmed_count, 0),
      },
      count: rows.length,
      attendees: rows.map((r) => ({ ...r, ticket_id: formatTicketId(r.registration_id) })),
    });
  } catch (err) {
    next(err);
  }
};

export const checkInAttendee = async (req, res, next) => {
  try {
    const registrationId = Number(req.params.id);
    if (!Number.isInteger(registrationId) || registrationId <= 0) {
      throw new AppError('Invalid registration ID.', 400);
    }

    const desiredState = typeof req.body.checked_in === 'boolean' ? req.body.checked_in : true;

    const regRes = await query(
      `SELECT r.*, e.organizer_id, e.title AS event_title, e.status AS event_status
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       WHERE r.id = $1`,
      [registrationId]
    );

    if (regRes.rows.length === 0) {
      throw new AppError('Registration not found.', 404);
    }

    const reg = regRes.rows[0];
    if (req.user.role !== 'admin' && reg.organizer_id !== req.user.id) {
      throw new AppError('You do not have permission to check in attendees for this event.', 403);
    }

    if (reg.status !== 'confirmed') {
      throw new AppError('Only confirmed registrations can be checked in.', 400);
    }

    if (reg.event_status === 'cancelled') {
      throw new AppError('Cannot check in attendees for a cancelled event.', 400);
    }

    // Strictly honors PostgreSQL CHECK valid_checkin:
    // (checked_in = FALSE AND check_in_time IS NULL) OR (checked_in = TRUE AND check_in_time IS NOT NULL)
    const { rows } = desiredState
      ? await query(
          `UPDATE registrations
           SET checked_in = TRUE, check_in_time = CURRENT_TIMESTAMP
           WHERE id = $1
           RETURNING *`,
          [registrationId]
        )
      : await query(
          `UPDATE registrations
           SET checked_in = FALSE, check_in_time = NULL
           WHERE id = $1
           RETURNING *`,
          [registrationId]
        );

    if (desiredState) {
      await query(
        `INSERT INTO notifications (user_id, title, message)
         VALUES ($1, $2, $3)`,
        [reg.attendee_id, 'Checked In', `You have been checked in to "${reg.event_title}". Enjoy the event!`]
      );
    }

    res.json({
      success: true,
      message: desiredState ? 'Attendee checked in successfully.' : 'Check-in reverted.',
      registration: { ...rows[0], ticket_id: formatTicketId(rows[0].id) },
    });
  } catch (err) {
    next(err);
  }
};

export const checkInByTicket = async (req, res, next) => {
  try {
    const { ticket_id, event_id } = req.body;
    const registrationId = parseTicketId(ticket_id);

    if (!registrationId) {
      throw new AppError('Invalid Ticket ID format. Use format like EVT-00012 or 12.', 400);
    }

    const regRes = await query(
      `SELECT
         r.id AS registration_id,
         r.attendee_id,
         r.event_id,
         r.status,
         r.checked_in,
         r.check_in_time,
         r.registration_date,
         u.name AS attendee_name,
         u.email AS attendee_email,
         e.organizer_id,
         e.title AS event_title,
         e.location AS event_location,
         e.event_date,
         e.start_time,
         e.capacity,
         e.status AS event_status
       FROM registrations r
       JOIN users u ON u.id = r.attendee_id
       JOIN events e ON e.id = r.event_id
       WHERE r.id = $1`,
      [registrationId]
    );

    if (regRes.rows.length === 0) {
      throw new AppError(`No ticket found for ID "${formatTicketId(registrationId)}".`, 404);
    }

    const reg = regRes.rows[0];
    const ticketLabel = formatTicketId(reg.registration_id);

    if (req.user.role !== 'admin' && reg.organizer_id !== req.user.id) {
      throw new AppError('This ticket belongs to another organizer’s event.', 403);
    }

    if (event_id && Number(event_id) !== reg.event_id) {
      throw new AppError(
        `Ticket ${ticketLabel} belongs to "${reg.event_title}", not the selected event.`,
        400
      );
    }

    if (reg.event_status === 'cancelled') {
      throw new AppError(`Event "${reg.event_title}" has been cancelled.`, 400);
    }

    if (reg.status !== 'confirmed') {
      throw new AppError(`Ticket ${ticketLabel} has been cancelled and cannot be checked in.`, 400);
    }

    if (reg.checked_in) {
      const statsRes = await query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_count,
           COUNT(*) FILTER (WHERE status = 'confirmed' AND checked_in = TRUE)::int AS checked_in_count
         FROM registrations
         WHERE event_id = $1`,
        [reg.event_id]
      );
      return res.status(409).json({
        success: false,
        alreadyCheckedIn: true,
        message: `Ticket ${ticketLabel} (${reg.attendee_name}) was already checked in.`,
        ticket: { ...reg, ticket_id: ticketLabel },
        stats: {
          ...statsRes.rows[0],
          capacity: reg.capacity,
          available_seats: Math.max(reg.capacity - statsRes.rows[0].confirmed_count, 0),
        },
      });
    }

    // Honors valid_checkin constraint: checked_in = TRUE AND check_in_time IS NOT NULL
    const updRes = await query(
      `UPDATE registrations
       SET checked_in = TRUE, check_in_time = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING checked_in, check_in_time`,
      [registrationId]
    );

    await query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3)`,
      [
        reg.attendee_id,
        'Checked In',
        `Ticket ${ticketLabel} verified! You are checked in to "${reg.event_title}".`,
      ]
    );

    const statsRes = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_count,
         COUNT(*) FILTER (WHERE status = 'confirmed' AND checked_in = TRUE)::int AS checked_in_count
       FROM registrations
       WHERE event_id = $1`,
      [reg.event_id]
    );

    res.json({
      success: true,
      message: `${reg.attendee_name} (${ticketLabel}) checked in to "${reg.event_title}".`,
      ticket: {
        ...reg,
        ticket_id: ticketLabel,
        checked_in: updRes.rows[0].checked_in,
        check_in_time: updRes.rows[0].check_in_time,
      },
      stats: {
        ...statsRes.rows[0],
        capacity: reg.capacity,
        available_seats: Math.max(reg.capacity - statsRes.rows[0].confirmed_count, 0),
      },
    });
  } catch (err) {
    next(err);
  }
};
