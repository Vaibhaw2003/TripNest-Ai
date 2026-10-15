import { Router } from 'express';
import authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema
} from '../validators/auth.validators.js';

const router = Router();

router.post('/register', validate(registerSchema, 'body'), authController.register);
router.post('/login', validate(loginSchema, 'body'), authController.login);
router.get('/profile', requireAuth, authController.getProfile);
router.put('/profile', requireAuth, validate(updateProfileSchema, 'body'), authController.updateProfile);

export default router;
