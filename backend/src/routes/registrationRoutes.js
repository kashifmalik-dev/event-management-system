import { Router } from 'express';
import { body } from 'express-validator';
import {
  getMyRegistrations,
  cancelRegistration,
  checkInAttendee,
} from '../controllers/registrationController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/my', authenticate, authorize('attendee'), getMyRegistrations);
router.patch('/:id/cancel', authenticate, cancelRegistration);
router.patch(
  '/:id/check-in',
  authenticate,
  authorize('organizer', 'admin'),
  [
    body('checked_in').optional().isBoolean().withMessage('checked_in must be true or false.'),
    validate,
  ],
  checkInAttendee
);

export default router;
