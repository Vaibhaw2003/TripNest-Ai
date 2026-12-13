import { z } from 'zod';

export const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty'),
  conversationId: z.string().optional(),
  sessionId: z.string().optional(),
  mood: z.string().optional().nullable(),
  model: z.string().trim().min(1).max(64).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1)
      })
    )
    .max(30)
    .optional(),
  context: z
    .object({
      destination: z.string().optional(),
      budget: z.number().optional(),
      travelers: z.number().optional(),
      interests: z.array(z.string()).optional(),
      mood: z.string().optional(),
      preferredMood: z.string().optional(),
      location: z.string().nullable().optional(),
      historyCount: z.number().optional()
    })
    .optional()
});

export const itineraryGenerationSchema = z.object({
  destination: z.string().trim().min(1, 'Destination is required'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  durationDays: z.coerce.number().int().min(1).max(30).optional().default(3),
  travelers: z.coerce.number().int().min(1).optional().default(1),
  budget: z.coerce.number().positive().optional().default(30000),
  currency: z.string().optional().default('INR'),
  interests: z.array(z.string()).optional().default(['culture', 'sightseeing', 'food']),
  pace: z.string().optional().default('moderate'),
  transport: z.string().optional().default('Mixed')
});

export const feedbackSchema = z.object({
  feedbackType: z.enum(['positive', 'negative']),
  mistakeType: z.enum(['too_expensive', 'too_hectic', 'not_my_vibe', 'too_crowded', 'already_visited', 'other']).optional().nullable(),
  userNote: z.string().optional().default(''),
  situationState: z.record(z.any()).optional().default({}),
  actionTaken: z.string().optional().default(''),
  conversationId: z.string().optional(),
  messageId: z.string().optional()
});

export default {
  chatSchema,
  itineraryGenerationSchema,
  feedbackSchema
};
