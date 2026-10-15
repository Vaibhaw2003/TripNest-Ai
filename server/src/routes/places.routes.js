import { Router } from 'express';
import placesController from '../controllers/places.controller.js';
import { validate } from '../middleware/validate.js';
import {
  nearbyPlacesQuerySchema,
  searchPlacesQuerySchema
} from '../validators/places.validators.js';

const router = Router();

router.get('/nearby', validate(nearbyPlacesQuerySchema, 'query'), placesController.getNearbyPlaces);
router.get('/search', validate(searchPlacesQuerySchema, 'query'), placesController.searchPlaces);
router.get('/:id', placesController.getPlaceById);

export default router;
