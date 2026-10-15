import { Router } from 'express';
import aiController from '../controllers/ai.controller.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  chatSchema,
  itineraryGenerationSchema,
  feedbackSchema
} from '../validators/ai.validators.js';

const router = Router();

router.post('/chat', optionalAuth, validate(chatSchema, 'body'), aiController.chat);
router.post('/itinerary', validate(itineraryGenerationSchema, 'body'), aiController.generateItinerary);
router.post('/budget', aiController.estimateBudget);
router.post('/feedback', optionalAuth, validate(feedbackSchema, 'body'), aiController.submitFeedback);
router.get('/model-stats', aiController.getModelStats);

export default router;
