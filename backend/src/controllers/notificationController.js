import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

export const getMyNotifications = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, title, message, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    const unreadCount = rows.filter((n) => !n.is_read).length;

    res.json({
      success: true,
      unreadCount,
      notifications: rows,
    });
  } catch (err) {
    next(err);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const notifId = Number(req.params.id);
    if (!Number.isInteger(notifId) || notifId <= 0) {
      throw new AppError('Invalid notification ID.', 400);
    }

    const { rows } = await query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [notifId, req.user.id]
    );

    if (rows.length === 0) {
      throw new AppError('Notification not found.', 404);
    }

    res.json({
      success: true,
      notification: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    await query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (err) {
    next(err);
  }
};
