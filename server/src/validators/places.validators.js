import { z } from 'zod';

export const nearbyPlacesQuerySchema = z.object({
  lat: z.coerce.number({ invalid_type_error: 'Latitude must be a valid number' }),
  lng: z.coerce.number({ invalid_type_error: 'Longitude must be a valid number' }),
  radius: z.coerce.number().positive().max(100000).optional().default(25000),
  category: z.string().optional()
});

export const searchPlacesQuerySchema = z.object({
  q: z.string().optional().default('India'),
  category: z.string().optional(),
  limit: z.coerce.number().int().positive().max(50).optional().default(20)
});

export const savePlaceSchema = z.object({
  provider: z.string().default('demo'),
  providerPlaceId: z.string().min(1, 'providerPlaceId is required'),
  name: z.string().min(1, 'Name is required'),
  category: z.string().optional().default('attraction'),
  coordinates: z
    .object({
      lat: z.number(),
      lng: z.number()
    })
    .optional(),
  address: z.string().optional().default(''),
  externalUrl: z.string().url().or(z.literal('')).optional().default(''),
  imageUrl: z.string().url().or(z.literal('')).optional().default('')
});

export default {
  nearbyPlacesQuerySchema,
  searchPlacesQuerySchema,
  savePlaceSchema
};
