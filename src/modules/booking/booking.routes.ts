import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import {
  cancelBookingController,
  createBookingController,
  getUserBookingsController,
} from './booking.controller';
import { createBookingSchema } from './booking.schema';

const router = Router();

router.post('/', authenticate, validateRequest({ body: createBookingSchema }), createBookingController);
router.get('/', authenticate, getUserBookingsController);
router.patch('/:id/cancel', authenticate, cancelBookingController);

export default router;
