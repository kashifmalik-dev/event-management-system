import { Router } from 'express';
import { body } from 'express-validator';
import {
  listUsers,
  approveOrganizer,
  rejectOrganizer,
  updateUserStatus,
  listAllEvents,
  getPlatformActivity,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/users', listUsers);
router.patch('/users/:id/approve', approveOrganizer);
router.patch('/users/:id/reject', rejectOrganizer);
router.patch(
  '/users/:id/status',
  [body('is_active').isBoolean().withMessage('is_active must be a boolean.'), validate],
  updateUserStatus
);
router.get('/events', listAllEvents);
router.get('/activity', getPlatformActivity);

export default router;
