import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'attendee' } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    // Prevent public registration of admin accounts
    if (!['attendee', 'organizer'].includes(role)) {
      throw new AppError('Public registration is allowed only for attendee or organizer roles.', 400);
    }

    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Organizers require Admin approval before they can sign in (using existing is_active column)
    const isActive = role === 'attendee';

    const { rows } = await query(
      `INSERT INTO users (name, email, password, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, is_active, created_at`,
      [name.trim(), normalizedEmail, hashedPassword, role, isActive]
    );

    const user = rows[0];

    if (role === 'organizer') {
      // Notify all active admins of the pending organizer request
      await query(
        `INSERT INTO notifications (user_id, title, message)
         SELECT id, $1, $2
         FROM users
         WHERE role = 'admin' AND is_active = TRUE`,
        [
          'New Organizer Approval Request',
          `${user.name} (${user.email}) registered as an organizer and is waiting for approval.`,
        ]
      );

      return res.status(201).json({
        success: true,
        pendingApproval: true,
        message: 'Organizer account created! It is pending admin approval before you can sign in.',
        user,
      });
    }

    // Welcome notification for attendee
    await query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3)`,
      [user.id, 'Welcome to Eventra', 'Discover upcoming events, reserve your seat, and manage your bookings from your dashboard.']
    );

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const { rows } = await query(
      `SELECT id, name, email, password, role, is_active, created_at
       FROM users
       WHERE email = $1`,
      [normalizedEmail]
    );

    if (rows.length === 0) {
      throw new AppError('Invalid email or password.', 401);
    }

    const userRecord = rows[0];
    const isMatch = await bcrypt.compare(password, userRecord.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!userRecord.is_active) {
      const msg =
        userRecord.role === 'organizer'
          ? 'Your organizer account is pending admin approval or has been deactivated.'
          : 'Your account has been blocked or deactivated. Please contact an administrator.';
      throw new AppError(msg, 403);
    }

    const { password: _password, ...user } = userRecord;
    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT COUNT(*)::int AS unread_count
       FROM notifications
       WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );

    return res.json({
      success: true,
      user: req.user,
      unreadNotifications: rows[0].unread_count,
    });
  } catch (err) {
    next(err);
  }
};
