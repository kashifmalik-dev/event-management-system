import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

export const listUsers = async (req, res, next) => {
  try {
    const { role, is_active, search } = req.query;
    const params = [];
    const conditions = [];

    if (role && role !== 'all') {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }
    if (is_active === 'true') {
      conditions.push('u.is_active = TRUE');
    } else if (is_active === 'false') {
      conditions.push('u.is_active = FALSE');
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(
      `SELECT
         u.id, u.name, u.email, u.role, u.is_active, u.created_at,
         COUNT(DISTINCT e.id)::int AS events_created,
         COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'confirmed')::int AS active_registrations
       FROM users u
       LEFT JOIN events e ON e.organizer_id = u.id
       LEFT JOIN registrations r ON r.attendee_id = u.id
       ${whereClause}
       GROUP BY u.id
       ORDER BY u.created_at DESC`,
      params
    );

    res.json({
      success: true,
      count: rows.length,
      users: rows,
    });
  } catch (err) {
    next(err);
  }
};

export const approveOrganizer = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user ID.', 400);
    }

    const userRes = await query('SELECT id, name, role, is_active FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    const target = userRes.rows[0];
    if (target.role !== 'organizer') {
      throw new AppError('Only organizer accounts can be approved via this endpoint.', 400);
    }

    const { rows } = await query(
      `UPDATE users
       SET is_active = TRUE
       WHERE id = $1
       RETURNING id, name, email, role, is_active, created_at`,
      [userId]
    );

    await query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3)`,
      [userId, 'Organizer Account Approved', 'Your organizer account has been approved! You can now create and publish events.']
    );

    res.json({
      success: true,
      message: `${target.name} has been approved as an organizer.`,
      user: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const rejectOrganizer = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user ID.', 400);
    }

    const userRes = await query('SELECT id, name, role FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    const target = userRes.rows[0];
    if (target.role !== 'organizer') {
      throw new AppError('Only organizer accounts can be rejected via this endpoint.', 400);
    }

    // If the organizer has no events or registrations, remove the rejected request cleanly; otherwise deactivate
    const refRes = await query(
      `SELECT
         (SELECT COUNT(*)::int FROM events WHERE organizer_id = $1) AS event_count,
         (SELECT COUNT(*)::int FROM registrations WHERE attendee_id = $1) AS reg_count`,
      [userId]
    );

    if (refRes.rows[0].event_count === 0 && refRes.rows[0].reg_count === 0) {
      await query('DELETE FROM users WHERE id = $1', [userId]);
      return res.json({
        success: true,
        message: `Organizer application for ${target.name} was rejected and removed.`,
        deleted: true,
      });
    }

    const { rows } = await query(
      `UPDATE users
       SET is_active = FALSE
       WHERE id = $1
       RETURNING id, name, email, role, is_active, created_at`,
      [userId]
    );

    return res.json({
      success: true,
      message: `Organizer ${target.name} was deactivated (existing event records preserved).`,
      deleted: false,
      user: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user ID.', 400);
    }

    if (userId === req.user.id) {
      throw new AppError('You cannot deactivate your own admin account.', 400);
    }

    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') {
      throw new AppError('is_active must be a boolean.', 400);
    }

    const { rows } = await query(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2
       RETURNING id, name, email, role, is_active, created_at`,
      [is_active, userId]
    );

    if (rows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    await query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3)`,
      [
        userId,
        is_active ? 'Account Reactivated' : 'Account Deactivated',
        is_active
          ? 'Your Eventra account has been reactivated by an administrator.'
          : 'Your Eventra account has been deactivated by an administrator.',
      ]
    );

    res.json({
      success: true,
      message: is_active ? 'User activated successfully.' : 'User blocked/deactivated successfully.',
      user: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const listAllEvents = async (req, res, next) => {
  try {
    const { status, search, category } = req.query;
    const params = [];
    const conditions = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    }
    if (category && category !== 'all') {
      params.push(Number(category));
      conditions.push(`e.category_id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(e.title ILIKE $${params.length} OR e.location ILIKE $${params.length} OR u.name ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(
      `SELECT
         e.id, e.organizer_id, e.category_id, e.title, e.location, e.event_date,
         e.start_time, e.end_time, e.capacity, e.status, e.image_url, e.created_at,
         u.name AS organizer_name, u.email AS organizer_email,
         c.name AS category_name,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS registered_count,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed' AND r.checked_in = TRUE)::int AS checked_in_count
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN registrations r ON r.event_id = e.id
       ${whereClause}
       GROUP BY e.id, u.name, u.email, c.name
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

export const getPlatformActivity = async (_req, res, next) => {
  try {
    const { rows } = await query(
      `(
         SELECT 'registration' AS type,
                r.id AS ref_id,
                u.name || CASE WHEN r.status = 'cancelled' THEN ' cancelled registration for ' ELSE ' registered for ' END || e.title AS description,
                r.status AS meta,
                r.registration_date AS occurred_at
         FROM registrations r
         JOIN users u ON u.id = r.attendee_id
         JOIN events e ON e.id = r.event_id
       )
       UNION ALL
       (
         SELECT 'event' AS type,
                e.id AS ref_id,
                u.name || ' created event "' || e.title || '"' AS description,
                e.status AS meta,
                e.created_at AS occurred_at
         FROM events e
         JOIN users u ON u.id = e.organizer_id
       )
       UNION ALL
       (
         SELECT 'user' AS type,
                u.id AS ref_id,
                u.name || ' joined as ' || u.role || CASE WHEN u.is_active = FALSE THEN ' (pending/inactive)' ELSE '' END AS description,
                u.role AS meta,
                u.created_at AS occurred_at
         FROM users u
       )
       ORDER BY occurred_at DESC
       LIMIT 25`
    );

    res.json({
      success: true,
      count: rows.length,
      activities: rows,
    });
  } catch (err) {
    next(err);
  }
};
