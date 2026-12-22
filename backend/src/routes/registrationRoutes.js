import { Router } from 'express';
import { body } from 'express-validator';
import {
  getMyRegistrations,
  cancelRegistration,
  checkInAttendee,
  checkInByTicket,
} from '../controllers/registrationController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/my', authenticate, authorize('attendee'), getMyRegistrations);
router.post(
  '/check-in-by-ticket',
  authenticate,
  authorize('organizer', 'admin'),
  [
    body('ticket_id').trim().notEmpty().withMessage('Ticket ID is required (e.g., EVT-00012).'),
    body('event_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Invalid event ID.'),
    validate,
  ],
  checkInByTicket
);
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
