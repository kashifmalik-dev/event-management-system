import { Router } from 'express';
import {
  getAttendeeDashboard,
  getOrganizerDashboard,
  getAdminDashboard,
} from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/attendee', authenticate, authorize('attendee'), getAttendeeDashboard);
router.get('/organizer', authenticate, authorize('organizer', 'admin'), getOrganizerDashboard);
router.get('/admin', authenticate, authorize('admin'), getAdminDashboard);

export default router;
