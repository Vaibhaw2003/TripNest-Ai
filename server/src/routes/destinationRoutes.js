import { Router } from 'express';
import destinationController from '../controllers/destinationController.js';

const router = Router();

router.get('/nearby', destinationController.getNearbyDestinations);
router.get('/search', destinationController.searchDestinations);
router.get('/reverse', destinationController.reverseGeocodeLocation);

export default router;
