import { Router } from 'express';
import tripsController from '../controllers/trips.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTripSchema,
  updateTripSchema
} from '../validators/trip.validators.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createTripSchema, 'body'), tripsController.createTrip);
router.get('/', tripsController.getTrips);
router.get('/:id', tripsController.getTrip);
router.put('/:id', validate(updateTripSchema, 'body'), tripsController.updateTrip);
router.delete('/:id', tripsController.deleteTrip);

export default router;
