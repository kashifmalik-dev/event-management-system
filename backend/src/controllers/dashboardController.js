import { query } from '../config/db.js';

export const getAttendeeDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const statsRes = await query(
      `SELECT
         COUNT(*) FILTER (WHERE r.status = 'confirmed')::int AS total_confirmed,
         COUNT(*) FILTER (WHERE r.status = 'confirmed' AND e.event_date >= CURRENT_DATE AND e.status != 'cancelled')::int AS upcoming_count,
         COUNT(*) FILTER (WHERE r.status = 'confirmed' AND (e.event_date < CURRENT_DATE OR e.status = 'completed'))::int AS previous_count,
         COUNT(*) FILTER (WHERE r.status = 'cancelled' OR e.status = 'cancelled')::int AS cancelled_count,
         COUNT(*) FILTER (WHERE r.status = 'confirmed' AND r.checked_in = TRUE)::int AS checked_in_count
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       WHERE r.attendee_id = $1`,
      [userId]
    );

    const upcomingRes = await query(
      `SELECT
         r.id AS registration_id, r.status AS registration_status, r.checked_in, r.registration_date,
         e.id AS event_id, e.title, e.location, e.event_date, e.start_time, e.end_time, e.image_url, e.status AS event_status,
         c.name AS category_name, u.name AS organizer_name
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       JOIN categories c ON c.id = e.category_id
       JOIN users u ON u.id = e.organizer_id
       WHERE r.attendee_id = $1 AND r.status = 'confirmed' AND e.event_date >= CURRENT_DATE AND e.status != 'cancelled'
       ORDER BY e.event_date ASC, e.start_time ASC
       LIMIT 6`,
      [userId]
    );

    res.json({
      success: true,
      stats: statsRes.rows[0],
      upcomingEvents: upcomingRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

export const getOrganizerDashboard = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const params = isAdmin ? [] : [req.user.id];
    const eventFilter = isAdmin ? '' : 'WHERE e.organizer_id = $1';

    const statsRes = await query(
      `SELECT
         COUNT(DISTINCT e.id)::int AS total_events,
         COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'published')::int AS published_events,
         COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'draft')::int AS draft_events,
         COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'cancelled')::int AS cancelled_events,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS total_registrations,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed' AND r.checked_in = TRUE)::int AS total_checked_in,
         COUNT(r.id) FILTER (WHERE r.status = 'cancelled')::int AS total_cancelled_registrations
       FROM events e
       LEFT JOIN registrations r ON r.event_id = e.id
       ${eventFilter}`,
      params
    );

    // Accurate sum of event capacities
    const capRes = await query(
      `SELECT COALESCE(SUM(capacity), 0)::int AS total_capacity
       FROM events e
       ${eventFilter}`,
      params
    );

    const eventsBreakdownRes = await query(
      `SELECT
         e.id, e.title, e.location, e.event_date, e.start_time, e.end_time,
         e.capacity, e.status, e.image_url, c.name AS category_name,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed')::int AS registered_count,
         COUNT(r.id) FILTER (WHERE r.status = 'confirmed' AND r.checked_in = TRUE)::int AS checked_in_count,
         COUNT(r.id) FILTER (WHERE r.status = 'cancelled')::int AS cancelled_count
       FROM events e
       JOIN categories c ON c.id = e.category_id
       LEFT JOIN registrations r ON r.event_id = e.id
       ${eventFilter}
       GROUP BY e.id, c.name
       ORDER BY e.event_date ASC`,
      params
    );

    const recentRegRes = await query(
      `SELECT
         r.id AS registration_id, r.status, r.checked_in, r.registration_date,
         u.name AS attendee_name, u.email AS attendee_email,
         e.id AS event_id, e.title AS event_title
       FROM registrations r
       JOIN users u ON u.id = r.attendee_id
       JOIN events e ON e.id = r.event_id
       ${eventFilter}
       ORDER BY r.registration_date DESC
       LIMIT 10`,
      params
    );

    const totalCapacity = capRes.rows[0].total_capacity;
    const totalRegistrations = statsRes.rows[0].total_registrations;
    const totalCheckedIn = statsRes.rows[0].total_checked_in;

    res.json({
      success: true,
      stats: {
        ...statsRes.rows[0],
        total_capacity: totalCapacity,
        fill_rate: totalCapacity > 0 ? Math.round((totalRegistrations / totalCapacity) * 100) : 0,
        check_in_rate: totalRegistrations > 0 ? Math.round((totalCheckedIn / totalRegistrations) * 100) : 0,
      },
      eventsBreakdown: eventsBreakdownRes.rows,
      recentRegistrations: recentRegRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminDashboard = async (_req, res, next) => {
  try {
    const userStatsRes = await query(
      `SELECT
         COUNT(*)::int AS total_users,
         COUNT(*) FILTER (WHERE role = 'admin')::int AS admin_count,
         COUNT(*) FILTER (WHERE role = 'organizer' AND is_active = TRUE)::int AS active_organizers,
         COUNT(*) FILTER (WHERE role = 'organizer' AND is_active = FALSE)::int AS pending_or_inactive_organizers,
         COUNT(*) FILTER (WHERE role = 'attendee')::int AS attendee_count,
         COUNT(*) FILTER (WHERE is_active = FALSE)::int AS inactive_users
       FROM users`
    );

    const eventStatsRes = await query(
      `SELECT
         COUNT(*)::int AS total_events,
         COUNT(*) FILTER (WHERE status = 'published')::int AS published_events,
         COUNT(*) FILTER (WHERE status = 'draft')::int AS draft_events,
         COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_events,
         COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_events,
         COALESCE(SUM(capacity), 0)::int AS total_capacity
       FROM events`
    );

    const regStatsRes = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'confirmed')::int AS total_registrations,
         COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_registrations,
         COUNT(*) FILTER (WHERE status = 'confirmed' AND checked_in = TRUE)::int AS total_checked_in
       FROM registrations`
    );

    const categoryDistRes = await query(
      `SELECT c.id, c.name, COUNT(e.id)::int AS event_count
       FROM categories c
       LEFT JOIN events e ON e.category_id = c.id
       GROUP BY c.id, c.name
       ORDER BY event_count DESC, c.name ASC`
    );

    const pendingOrganizersRes = await query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
              (SELECT COUNT(*)::int FROM events e WHERE e.organizer_id = u.id) AS event_count
       FROM users u
       WHERE u.role = 'organizer' AND u.is_active = FALSE
       ORDER BY u.created_at DESC`
    );

    res.json({
      success: true,
      stats: {
        users: userStatsRes.rows[0],
        events: eventStatsRes.rows[0],
        registrations: regStatsRes.rows[0],
      },
      categoryDistribution: categoryDistRes.rows,
      pendingOrganizers: pendingOrganizersRes.rows,
    });
  } catch (err) {
    next(err);
  }
};
