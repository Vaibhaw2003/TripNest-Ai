import { z } from 'zod';

const activitySchema = z
  .object({
    name: z.string().min(1, 'Activity name is required'),
    description: z.string().optional().default(''),
    duration: z.string().optional().default(''),
    estimatedCost: z.number().nonnegative().optional(),
    cost: z.number().nonnegative().optional(),
    location: z.string().optional().default(''),
    type: z.string().optional(),
    category: z.string().optional()
  })
  .transform((val) => ({
    name: val.name,
    description: val.description || '',
    duration: val.duration || '',
    estimatedCost: val.estimatedCost ?? val.cost ?? 0,
    location: val.location || '',
    type: val.type || val.category || 'sightseeing'
  }));

const dayItinerarySchema = z
  .object({
    day: z.number().int().optional(),
    dayNumber: z.number().int().optional(),
    date: z.string().optional().default(''),
    morning: z.array(activitySchema).optional().default([]),
    afternoon: z.array(activitySchema).optional().default([]),
    evening: z.array(activitySchema).optional().default([])
  })
  .transform((val) => ({
    day: val.day || val.dayNumber || 1,
    date: val.date || '',
    morning: val.morning || [],
    afternoon: val.afternoon || [],
    evening: val.evening || []
  }));

const budgetBreakdownSchema = z.object({
  accommodation: z.number().nonnegative().optional().default(0),
  food: z.number().nonnegative().optional().default(0),
  transportation: z.number().nonnegative().optional().default(0),
  activities: z.number().nonnegative().optional().default(0),
  other: z.number().nonnegative().optional().default(0)
});

export const createTripSchema = z.object({
  title: z.string().optional(),
  destination: z.string().trim().min(1, 'Destination is required'),
  coordinates: z
    .object({
      lat: z.number(),
      lng: z.number()
    })
    .optional(),
  startDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
  endDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
  travelers: z.number().int().min(1, 'At least 1 traveler required').default(1),
  budget: z.number().nonnegative().optional(),
  currency: z.string().default('INR'),
  interests: z.array(z.string()).default([]),
  itinerary: z.array(dayItinerarySchema).optional().default([]),
  budgetBreakdown: budgetBreakdownSchema.optional(),
  notes: z.string().optional().default(''),
  status: z.enum(['draft', 'planned', 'completed']).default('draft')
});

export const updateTripSchema = createTripSchema.partial();

export default {
  createTripSchema,
  updateTripSchema
};
