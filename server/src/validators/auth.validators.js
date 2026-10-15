import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters long'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  preferences: z
    .object({
      budget: z.number().nonnegative().optional(),
      interests: z.array(z.string()).optional(),
      travelStyle: z.enum(['budget', 'standard', 'luxury', 'backpacker']).optional()
    })
    .optional()
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required')
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters long').optional(),
  preferences: z
    .object({
      budget: z.number().nonnegative().optional(),
      interests: z.array(z.string()).optional(),
      travelStyle: z.enum(['budget', 'standard', 'luxury', 'backpacker']).optional()
    })
    .optional()
});

export default {
  registerSchema,
  loginSchema,
  updateProfileSchema
};
