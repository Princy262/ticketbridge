import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';
import {
  eventSchema,
  listEvents,
  filterOptions,
  getEvent,
  myEvents,
  createEvent,
  updateEvent,
  publishEvent,
  unpublishEvent,
  deleteEvent,
} from '../controllers/eventController.js';
import { seatMap } from '../controllers/bookingController.js';

const router = Router();
const organizerOnly = [requireAuth, requireRole('organizer')];

// Public. Note: /meta/filters and /mine must come BEFORE /:id
router.get('/', listEvents);
router.get('/meta/filters', filterOptions);
router.get('/mine', ...organizerOnly, myEvents);
router.get('/:id/seats', optionalAuth, seatMap);
router.get('/:id', optionalAuth, getEvent);

// Organizer only
router.post('/', ...organizerOnly, validate(eventSchema), createEvent);
router.put('/:id', ...organizerOnly, validate(eventSchema), updateEvent);
router.post('/:id/publish', ...organizerOnly, publishEvent);
router.post('/:id/unpublish', ...organizerOnly, unpublishEvent);
router.delete('/:id', ...organizerOnly, deleteEvent);

export default router;