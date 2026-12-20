import { query } from '../config/db.js';

export const getCategories = async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.description, c.created_at,
              COUNT(e.id) FILTER (WHERE e.status = 'published')::int AS event_count
       FROM categories c
       LEFT JOIN events e ON e.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );

    res.json({
      success: true,
      count: rows.length,
      categories: rows,
    });
  } catch (err) {
    next(err);
  }
};
