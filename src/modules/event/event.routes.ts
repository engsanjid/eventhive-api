import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import {
  createEventController,
  deleteEventController,
  getAllEventsController,
  getEventByIdController,
  updateEventController,
} from './event.controller';
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from './event.schema';

const router = Router();

router.get('/', validateRequest({ query: listEventsQuerySchema }), getAllEventsController);
router.get('/:id', getEventByIdController);
router.post(
  '/',
  authenticate,
  authorizeRoles('organizer'),
  validateRequest({ body: createEventSchema }),
  createEventController
);
router.patch(
  '/:id',
  authenticate,
  authorizeRoles('organizer'),
  validateRequest({ body: updateEventSchema }),
  updateEventController
);
router.delete('/:id', authenticate, authorizeRoles('organizer'), deleteEventController);

export default router;
