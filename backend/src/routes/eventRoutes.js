import { Router } from 'express';
import { body } from 'express-validator';
import {
  listEvents,
  getMyEvents,
  getEventById,
  createEvent,
  updateEvent,
  publishEvent,
  cancelEvent,
  deleteEvent,
  updateEventCapacity,
} from '../controllers/eventController.js';
import { registerForEvent, getEventAttendees } from '../controllers/registrationController.js';
import { authenticate, optionalAuth, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const eventValidation = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters.'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters.'),
  body('category_id').isInt({ min: 1 }).withMessage('Please select a valid category.'),
  body('location').trim().isLength({ min: 2, max: 200 }).withMessage('Location is required.'),
  body('event_date').isDate().withMessage('Please provide a valid event date (YYYY-MM-DD).'),
  body('start_time')
    .matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .withMessage('Start time must be in HH:MM format.'),
  body('end_time')
    .matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .withMessage('End time must be in HH:MM format.'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be a positive whole number.'),
  body('image_url')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage('Image URL must be a string.'),
  body('status')
    .optional()
    .isIn(['draft', 'published', 'cancelled', 'completed'])
    .withMessage('Invalid event status.'),
  validate,
];

router.get('/', optionalAuth, listEvents);
router.get('/mine', authenticate, authorize('organizer', 'admin'), getMyEvents);
router.get('/:id', optionalAuth, getEventById);

router.post('/', authenticate, authorize('organizer', 'admin'), eventValidation, createEvent);
router.put('/:id', authenticate, authorize('organizer', 'admin'), eventValidation, updateEvent);
router.patch('/:id/publish', authenticate, authorize('organizer', 'admin'), publishEvent);
router.patch('/:id/cancel', authenticate, authorize('organizer', 'admin'), cancelEvent);
router.patch(
  '/:id/capacity',
  authenticate,
  authorize('organizer', 'admin'),
  [body('capacity').isInt({ min: 1 }).withMessage('Seat capacity must be a positive whole number.'), validate],
  updateEventCapacity
);
router.delete('/:id', authenticate, authorize('organizer', 'admin'), deleteEvent);

// Event registration & attendees endpoints
router.post('/:id/register', authenticate, authorize('attendee'), registerForEvent);
router.get('/:id/attendees', authenticate, authorize('organizer', 'admin'), getEventAttendees);

export default router;
