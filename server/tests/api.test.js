import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('TripNest AI Backend API Test Suite', () => {
  let authToken = '';
  let createdTripId = '';
  let savedPlaceId = '';

  beforeAll(async () => {
    // Set test env
    process.env.NODE_ENV = 'test';
  });

  describe('Health & Info Endpoints', () => {
    it('GET / should return online status', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('TripNest AI Backend API');
      expect(res.body.status).toBe('online');
    });

    it('GET /api/v1/health should return health check information', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.database).toBeDefined();
      expect(res.body.ai).toBeDefined();
    });
  });

  describe('Auth Endpoints', () => {
    it('POST /api/v1/auth/register should register a user and return token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Priya Sharma',
          email: `priya_${Date.now()}@example.com`,
          password: 'secretPassword123',
          preferences: {
            budget: 45000,
            interests: ['culture', 'street food'],
            travelStyle: 'standard'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBeDefined();
      expect(res.body.data.user.passwordHash).toBeUndefined();

      authToken = res.body.data.token;
    });

    it('POST /api/v1/auth/login should authenticate default demo user', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'demo@tripnest.ai',
          password: 'password123'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('GET /api/v1/auth/profile should fetch current user profile with token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.name).toBe('Priya Sharma');
    });

    it('GET /api/v1/auth/profile should fail with 401 without token', async () => {
      const res = await request(app).get('/api/v1/auth/profile');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Places Endpoints', () => {
    it('GET /api/v1/places/search should find matching places', async () => {
      const res = await request(app).get('/api/v1/places/search?q=Varanasi');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.places)).toBe(true);
      expect(res.body.data.places.length).toBeGreaterThan(0);
    });

    it('GET /api/v1/places/nearby should return places within radius of coordinates', async () => {
      const res = await request(app).get('/api/v1/places/nearby?lat=25.3176&lng=83.0062&radius=10000');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.places)).toBe(true);
      expect(res.body.data.places.length).toBeGreaterThan(0);
      for (const place of res.body.data.places) {
        expect(place.distance).toBeLessThanOrEqual(10);
      }
    });

    it('GET /api/v1/places/search?q=Red%20Fort should not return non-Indian places or fake API ratings', async () => {
      const res = await request(app).get('/api/v1/places/search?q=Red%20Fort');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.places)).toBe(true);
      for (const place of res.body.data.places) {
        expect(place.address?.toLowerCase() || '').not.toContain('northern ireland');
        expect(place.city?.toLowerCase() || '').not.toContain('carrickfergus');
      }
    });

    it('GET /api/v1/places/nearby should never return places outside the requested radius', async () => {
      // Mid-ocean / rural coordinate far from all catalog places with tight 5km radius
      const res = await request(app).get('/api/v1/places/nearby?lat=20.0&lng=78.0&radius=5000');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.places).toEqual([]);
    });

    it('GET /api/v1/places/:id should return single place details', async () => {
      const res = await request(app).get('/api/v1/places/demo-hotel-1');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.place.name).toBe('Taj Lake Palace Udaipur');
    });

    it('GET /api/v1/places/:id should return 404 for unknown place', async () => {
      const res = await request(app).get('/api/v1/places/unknown-invalid-id-999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('AI Endpoints', () => {
    it('POST /api/v1/ai/chat should return a helpful travel reply', async () => {
      const res = await request(app)
        .post('/api/v1/ai/chat')
        .send({
          message: 'What are the top things to do in Varanasi?',
          context: { destination: 'Varanasi' }
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reply).toBeDefined();
      expect(typeof res.body.data.reply).toBe('string');
      expect(res.body.data.conversationId).toBeDefined();
    });

    it('POST /api/v1/ai/itinerary should generate structured itinerary', async () => {
      const res = await request(app)
        .post('/api/v1/ai/itinerary')
        .send({
          destination: 'Jaipur',
          durationDays: 3,
          travelers: 2,
          budget: 35000,
          currency: 'INR',
          interests: ['sightseeing', 'food', 'culture']
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.itinerary.destination).toBe('Jaipur');
      expect(res.body.data.itinerary.itinerary.length).toBe(3);
      expect(res.body.data.itinerary.budgetBreakdown).toBeDefined();
    });

    it('POST /api/v1/ai/budget should return budget breakdown', async () => {
      const res = await request(app)
        .post('/api/v1/ai/budget')
        .send({
          destination: 'Goa',
          days: 4,
          travelers: 2,
          budget: 40000
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.breakdown.accommodation).toBeGreaterThan(0);
      expect(res.body.data.isEstimate).toBe(true);
    });
  });

  describe('Trips Endpoints', () => {
    it('POST /api/v1/trips should create a new trip for authenticated user', async () => {
      const res = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          destination: 'Udaipur',
          travelers: 2,
          budget: 50000,
          currency: 'INR',
          interests: ['palaces', 'lakes'],
          status: 'planned'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.trip.destination).toBe('Udaipur');
      createdTripId = res.body.data.trip._id || res.body.data.trip.id;
    });

    it('GET /api/v1/trips should list user trips', async () => {
      const res = await request(app)
        .get('/api/v1/trips')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.trips)).toBe(true);
      expect(res.body.data.trips.length).toBeGreaterThan(0);
    });

    it('GET /api/v1/trips/:id should fetch single trip', async () => {
      const res = await request(app)
        .get(`/api/v1/trips/${createdTripId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.trip.destination).toBe('Udaipur');
    });

    it('PUT /api/v1/trips/:id should update trip', async () => {
      const res = await request(app)
        .put(`/api/v1/trips/${createdTripId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          notes: 'Book boat ride around Jag Mandir Palace',
          budget: 55000
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.trip.notes).toBe('Book boat ride around Jag Mandir Palace');
    });

    it('DELETE /api/v1/trips/:id should delete trip', async () => {
      const res = await request(app)
        .delete(`/api/v1/trips/${createdTripId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Saved Places Endpoints', () => {
    it('POST /api/v1/saved-places should save a place', async () => {
      const res = await request(app)
        .post('/api/v1/saved-places')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          provider: 'demo',
          providerPlaceId: 'demo-attr-1',
          name: 'Taj Mahal',
          category: 'attraction',
          address: 'Agra, Uttar Pradesh'
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.savedPlace.name).toBe('Taj Mahal');
      savedPlaceId = res.body.data.savedPlace._id || res.body.data.savedPlace.id;
    });

    it('GET /api/v1/saved-places should return saved places for user', async () => {
      const res = await request(app)
        .get('/api/v1/saved-places')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.savedPlaces)).toBe(true);
      expect(res.body.data.savedPlaces.length).toBeGreaterThan(0);
    });

    it('DELETE /api/v1/saved-places/:id should remove saved place', async () => {
      const res = await request(app)
        .delete(`/api/v1/saved-places/${savedPlaceId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for undefined routes', async () => {
      const res = await request(app).get('/api/v1/non-existent-route');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should validate bad registration inputs with 400', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: '',
          email: 'not-an-email',
          password: '123'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
    });
  });

  describe('Geoapify Destinations Endpoints', () => {
    it('GET /api/destinations/nearby should return normalized nearby destinations within default radius with distanceKm', async () => {
      const res = await request(app).get('/api/destinations/nearby?lat=28.6139&lon=77.2090&radius=25000');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.destinations)).toBe(true);
      expect(res.body.data.destinations.length).toBeGreaterThan(0);
      expect(res.body.data.location).toBeDefined();
      expect(typeof res.body.data.destinations[0].distanceKm).toBe('number');
      expect(res.body.data.destinations[0].distanceKm).toBeLessThanOrEqual(25);
    });

    it('GET /api/destinations/nearby should enforce radius and never return out-of-radius fallback destinations', async () => {
      const res = await request(app).get('/api/destinations/nearby?lat=28.9845&lon=77.7064&radius=10000');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.destinations).toEqual([]);
    });

    it('GET /api/destinations/nearby should return 400 for invalid lat/lon', async () => {
      const res = await request(app).get('/api/destinations/nearby?lat=999&lon=77.7064');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/destinations/search should find destinations by city', async () => {
      const res = await request(app).get('/api/destinations/search?city=Varanasi');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.destinations)).toBe(true);
      expect(res.body.data.destinations.length).toBeGreaterThan(0);
      expect(res.body.data.location.city).toBe('Varanasi');
    });

    it('GET /api/destinations/search should return 400 when city is missing', async () => {
      const res = await request(app).get('/api/destinations/search?city=');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });
});
