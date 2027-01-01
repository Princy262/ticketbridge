import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { holdSchema, hold, cancel, getOrder } from '../controllers/bookingController.js';

const router = Router();

// 20 hold attempts per minute per IP
const holdLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please slow down' },
});

router.post('/hold', requireAuth, requireRole('attendee'), holdLimiter, validate(holdSchema), hold);
router.get('/:id', requireAuth, getOrder);
router.post('/:id/cancel', requireAuth, cancel);

export default router;