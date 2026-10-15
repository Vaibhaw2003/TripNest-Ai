import { Router } from 'express';
import savedPlacesController from '../controllers/savedPlaces.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { savePlaceSchema } from '../validators/places.validators.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(savePlaceSchema, 'body'), savedPlacesController.savePlace);
router.get('/', savedPlacesController.getSavedPlaces);
router.delete('/:id', savedPlacesController.deleteSavedPlace);

export default router;
