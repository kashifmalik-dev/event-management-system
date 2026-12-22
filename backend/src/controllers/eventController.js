import { query, withTransaction } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { formatTicketId } from '../utils/ticket.js';

const CATEGORY_DEFAULT_IMAGES = {
  technology: '/images/event-technology.jpg',
  music: '/images/event-music.jpg',
  sports: '/images/event-sports.jpg',
  food: '/images/event-food.jpg',
  education: '/images/event-education.jpg',
  entertainment: '/images/event-entertainment.jpg',
  'national events': '/images/event-national.jpg',
};

const getDefaultImageForCategory = async (categoryId) => {
  const { rows } = await query('SELECT name FROM categories WHERE id = $1', [categoryId]);
  if (rows.length === 0) return null;
  const key = rows[0].name.toLowerCase();
  return CATEGORY_DEFAULT_IMAGES[key] || '/images/event-technology.jpg';
};

export const listEvents = async (req, res, next) => {
  try {
    const { search, category, date, location, status, includePast } = req.query;
    const conditions = [];
    const params = [];

    // Public listing shows only published events unless admin/organizer filters appropriately
    if (req.user && req.user.role === 'admin' && status) {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    } else if (status === 'completed' || status === 'cancelled') {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    } else {
      conditions.push(`e.status = 'published'`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(e.title ILIKE $${params.length} OR e.description ILIKE $${params.length} OR e.location ILIKE $${params.length} OR c.name ILIKE $${params.length})`
      );
    }

    if (category && category !== 'all') {
      if (/^\d+$/.test(String(category))) {
        params.push(Number(category));
        conditions.push(`e.category_id = $${params.length}`);
      } else {
        params.push(String(category).trim());
        conditions.push(`LOWER(c.name) = LOWER($${params.length})`);
      }
    }

    if (date) {
      params.push(date);
      conditions.push(`e.event_date = $${params.length}`);
    }

    if (location && location.trim()) {
      params.push(`%${location.trim()}%`);
      conditions.push(`e.location ILIKE $${params.length}`);
    }

    if (includePast === 'false') {
      conditions.push(`e.event_date >= CURRENT_DATE`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const userId = req.user ? req.user.id : null;
    params.push(userId);
    const userParamIdx = params.length;

    const { rows } = await query(
      `SELECT
         e.id, e.organizer_id, e.category_id, e.title, e.description, e.location,
         e.event_date, e.start_time, e.end_time, e.capacity,
         e.image_url, e.image_public_id, e.status, e.created_at, e.updated_at,
         u.name AS organizer_name,
         c.name AS category_name,
         COALESCE(reg.confirmed_count, 0)::int AS registered_count,
         GREATEST(e.capacity - COALESCE(reg.confirmed_count, 0), 0)::int AS available_seats,
         my_reg.id AS my_registration_id,
         my_reg.status AS my_registration_status,
         my_reg.checked_in AS my_checked_in
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN (
         SELECT event_id, COUNT(*)::int AS confirmed_count
         FROM registrations
         WHERE status = 'confirmed'
         GROUP BY event_id
       ) reg ON reg.event_id = e.id
       LEFT JOIN registrations my_reg
         ON my_reg.event_id = e.id AND my_reg.attendee_id = $${userParamIdx}
       ${whereClause}
       ORDER BY e.event_date ASC, e.start_time ASC`,
      params
    );

    res.json({
      success: true,
      count: rows.length,
      events: rows,
    });
  } catch (err) {
    next(err);
  }
};

export const getMyEvents = async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [];
    const conditions = [];

    if (req.user.role === 'organizer') {
      params.push(req.user.id);
      conditions.push(`e.organizer_id = $${params.length}`);
    }

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(
      `SELECT
         e.id, e.organizer_id, e.category_id, e.title, e.description, e.location,
         e.event_date, e.start_time, e.end_time, e.capacity,
         e.image_url, e.image_public_id, e.status, e.created_at, e.updated_at,
         u.name AS organizer_name,
         c.name AS category_name,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS registered_count,
         COUNT(r.id) FILTER (WHERE r.status = 'cancelled')::int AS cancelled_count,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed' AND r.checked_in = TRUE)::int AS checked_in_count,
         GREATEST(e.capacity - COUNT(r.id) FILTER (WHERE r.status = 'confirmed'), 0)::int AS available_seats
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN registrations r ON r.event_id = e.id
       ${whereClause}
       GROUP BY e.id, u.name, c.name
       ORDER BY e.created_at DESC`,
      params
    );

    res.json({
      success: true,
      count: rows.length,
      events: rows,
    });
  } catch (err) {
    next(err);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const userId = req.user ? req.user.id : null;

    const { rows } = await query(
      `SELECT
         e.id, e.organizer_id, e.category_id, e.title, e.description, e.location,
         e.event_date, e.start_time, e.end_time, e.capacity,
         e.image_url, e.image_public_id, e.status, e.created_at, e.updated_at,
         u.name AS organizer_name,
         u.email AS organizer_email,
         c.name AS category_name,
         c.description AS category_description,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS registered_count,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed' AND r.checked_in = TRUE)::int AS checked_in_count,
         GREATEST(e.capacity - COUNT(r.id) FILTER (WHERE r.status = 'confirmed'), 0)::int AS available_seats,
         my_reg.id AS my_registration_id,
         my_reg.status AS my_registration_status,
         my_reg.checked_in AS my_checked_in,
         my_reg.check_in_time AS my_check_in_time,
         my_reg.registration_date AS my_registration_date
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN registrations r ON r.event_id = e.id
       LEFT JOIN registrations my_reg
         ON my_reg.event_id = e.id AND my_reg.attendee_id = $2
       WHERE e.id = $1
       GROUP BY e.id, u.name, u.email, c.name, c.description, my_reg.id, my_reg.status, my_reg.checked_in, my_reg.check_in_time, my_reg.registration_date`,
      [eventId, userId]
    );

    if (rows.length === 0) {
      throw new AppError('Event not found.', 404);
    }

    const event = rows[0];
    const isOwner = req.user && req.user.id === event.organizer_id;
    const isAdmin = req.user && req.user.role === 'admin';
    const hasRegistration = Boolean(event.my_registration_id);

    if (event.status === 'draft' && !isOwner && !isAdmin) {
      throw new AppError('This event is not published yet.', 403);
    }
    if (event.status === 'cancelled' && !isOwner && !isAdmin && !hasRegistration) {
      throw new AppError('This event has been cancelled.', 404);
    }

    res.json({
      success: true,
      event: {
        ...event,
        my_ticket_id: formatTicketId(event.my_registration_id),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const {
      category_id,
      title,
      description,
      location,
      event_date,
      start_time,
      end_time,
      capacity,
      image_url,
      image_public_id = null,
      status = 'draft',
    } = req.body;

    if (!['draft', 'published'].includes(status)) {
      throw new AppError('New events can only be created as draft or published.', 400);
    }

    if (end_time <= start_time) {
      throw new AppError('End time must be after start time.', 400);
    }

    const categoryDefaultImg = await getDefaultImageForCategory(Number(category_id));
    if (!categoryDefaultImg) {
      throw new AppError('Selected category does not exist.', 400);
    }

    const finalImageUrl = image_url && image_url.trim() ? image_url.trim() : categoryDefaultImg;

    const { rows } = await query(
      `INSERT INTO events (
         organizer_id, category_id, title, description, location,
         event_date, start_time, end_time, capacity,
         image_url, image_public_id, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        req.user.id,
        Number(category_id),
        title.trim(),
        description.trim(),
        location.trim(),
        event_date,
        start_time,
        end_time,
        Number(capacity),
        finalImageUrl,
        image_public_id,
        status,
      ]
    );

    res.status(201).json({
      success: true,
      message: status === 'published' ? 'Event created and published.' : 'Event saved as draft.',
      event: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const existingRes = await query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (existingRes.rows.length === 0) {
      throw new AppError('Event not found.', 404);
    }

    const existing = existingRes.rows[0];
    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      throw new AppError('You do not have permission to edit this event.', 403);
    }

    const {
      category_id = existing.category_id,
      title = existing.title,
      description = existing.description,
      location = existing.location,
      event_date = existing.event_date,
      start_time = existing.start_time,
      end_time = existing.end_time,
      capacity = existing.capacity,
      image_url = existing.image_url,
      image_public_id = existing.image_public_id,
      status = existing.status,
    } = req.body;

    if (String(end_time) <= String(start_time)) {
      throw new AppError('End time must be after start time.', 400);
    }

    // Ensure new capacity is not below current confirmed registrations
    const regCountRes = await query(
      `SELECT COUNT(*)::int AS confirmed_count
       FROM registrations
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );
    const confirmedCount = regCountRes.rows[0].confirmed_count;
    if (Number(capacity) < confirmedCount) {
      throw new AppError(
        `Capacity cannot be less than the ${confirmedCount} confirmed registration(s).`,
        400
      );
    }

    const categoryDefaultImg = await getDefaultImageForCategory(Number(category_id));
    if (!categoryDefaultImg) {
      throw new AppError('Selected category does not exist.', 400);
    }

    const finalImageUrl = image_url && image_url.trim() ? image_url.trim() : categoryDefaultImg;

    const { rows } = await query(
      `UPDATE events
       SET category_id = $1,
           title = $2,
           description = $3,
           location = $4,
           event_date = $5,
           start_time = $6,
           end_time = $7,
           capacity = $8,
           image_url = $9,
           image_public_id = $10,
           status = $11,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $12
       RETURNING *`,
      [
        Number(category_id),
        title.trim(),
        description.trim(),
        location.trim(),
        event_date,
        start_time,
        end_time,
        Number(capacity),
        finalImageUrl,
        image_public_id,
        status,
        eventId,
      ]
    );

    res.json({
      success: true,
      message: 'Event updated successfully.',
      event: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const publishEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const existingRes = await query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (existingRes.rows.length === 0) {
      throw new AppError('Event not found.', 404);
    }

    const existing = existingRes.rows[0];
    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      throw new AppError('You do not have permission to publish this event.', 403);
    }

    if (existing.status === 'cancelled') {
      throw new AppError('Cancelled events cannot be published.', 400);
    }

    const { rows } = await query(
      `UPDATE events
       SET status = 'published', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [eventId]
    );

    res.json({
      success: true,
      message: 'Event published and is now visible to attendees.',
      event: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const cancelEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const updatedEvent = await withTransaction(async (client) => {
      const existingRes = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [eventId]);
      if (existingRes.rows.length === 0) {
        throw new AppError('Event not found.', 404);
      }

      const existing = existingRes.rows[0];
      if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
        throw new AppError('You do not have permission to cancel this event.', 403);
      }

      if (existing.status === 'cancelled') {
        throw new AppError('This event is already cancelled.', 400);
      }

      const { rows } = await client.query(
        `UPDATE events
         SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [eventId]
      );

      // Notify all confirmed attendees
      await client.query(
        `INSERT INTO notifications (user_id, title, message)
         SELECT attendee_id, $1, $2
         FROM registrations
         WHERE event_id = $3 AND status = 'confirmed'`,
        [
          'Event Cancelled',
          `The event "${existing.title}" scheduled for ${existing.event_date.toISOString ? existing.event_date.toISOString().slice(0, 10) : existing.event_date} has been cancelled by the organizer.`,
          eventId,
        ]
      );

      return rows[0];
    });

    res.json({
      success: true,
      message: 'Event cancelled and registered attendees have been notified.',
      event: updatedEvent,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const existingRes = await query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (existingRes.rows.length === 0) {
      throw new AppError('Event not found.', 404);
    }

    const existing = existingRes.rows[0];
    if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
      throw new AppError('You do not have permission to delete this event.', 403);
    }

    const regCountRes = await query(
      'SELECT COUNT(*)::int AS total FROM registrations WHERE event_id = $1',
      [eventId]
    );
    if (regCountRes.rows[0].total > 0) {
      throw new AppError(
        'This event has existing registration records and cannot be deleted. Please cancel the event instead.',
        409
      );
    }

    await query('DELETE FROM events WHERE id = $1', [eventId]);

    res.json({
      success: true,
      message: 'Event deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

export const updateEventCapacity = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID.', 400);
    }

    const newCapacity = Number(req.body.capacity);
    if (!Number.isInteger(newCapacity) || newCapacity < 1) {
      throw new AppError('Seat capacity must be a positive whole number.', 400);
    }

    const updated = await withTransaction(async (client) => {
      const existingRes = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [eventId]);
      if (existingRes.rows.length === 0) {
        throw new AppError('Event not found.', 404);
      }

      const existing = existingRes.rows[0];
      if (req.user.role !== 'admin' && existing.organizer_id !== req.user.id) {
        throw new AppError('You do not have permission to update seats for this event.', 403);
      }

      const regRes = await client.query(
        `SELECT COUNT(*)::int AS confirmed_count
         FROM registrations
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId]
      );
      const confirmedCount = regRes.rows[0].confirmed_count;

      if (newCapacity < confirmedCount) {
        throw new AppError(
          `Cannot reduce seats below ${confirmedCount} confirmed registration(s).`,
          400
        );
      }

      const { rows } = await client.query(
        `UPDATE events
         SET capacity = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [newCapacity, eventId]
      );

      return {
        event: {
          ...rows[0],
          registered_count: confirmedCount,
          available_seats: Math.max(newCapacity - confirmedCount, 0),
        },
        previousCapacity: existing.capacity,
      };
    });

    res.json({
      success: true,
      message: `Seat capacity updated from ${updated.previousCapacity} to ${updated.event.capacity}.`,
      event: updated.event,
    });
  } catch (err) {
    next(err);
  }
};
