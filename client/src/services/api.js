import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (typeof window !== 'undefined' && !['/login', '/register'].includes(window.location.pathname)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Health check
export const getHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

// Places APIs
export const getNearbyPlaces = async (params = {}) => {
  const response = await api.get('/places/nearby', { params });
  return response.data;
};

export const searchPlaces = async (params = {}) => {
  const response = await api.get('/places/search', {
    params: typeof params === 'string' ? { q: params } : params,
  });
  return response.data;
};

export const getPlaceById = async (id) => {
  const response = await api.get(`/places/${id}`);
  return response.data;
};

// Dynamic Geoapify Destinations APIs
export const getNearbyDestinations = async ({ lat, lon, radius = 50000, limit = 16, refresh = false }) => {
  const response = await api.get('/destinations/nearby', {
    params: { lat, lon, radius, limit, ...(refresh ? { refresh: 'true' } : {}) },
  });
  return response.data;
};

export const searchDestinationsByCity = async ({ city, limit = 16, refresh = false }) => {
  const response = await api.get('/destinations/search', {
    params: { city, limit, ...(refresh ? { refresh: 'true' } : {}) },
  });
  return response.data;
};

export const reverseGeocodeCoords = async (lat, lon) => {
  const response = await api.get('/destinations/reverse', {
    params: { lat, lon },
  });
  return response.data;
};

// AI APIs
export const chatWithAI = async (message, context = {}, optionsOrMood = null) => {
  const payload = { message, context };
  if (typeof optionsOrMood === 'string') {
    payload.mood = optionsOrMood;
  } else if (optionsOrMood && typeof optionsOrMood === 'object') {
    const { mood, conversationId, messages, model } = optionsOrMood;
    if (mood) payload.mood = mood;
    if (conversationId) payload.conversationId = conversationId;
    if (Array.isArray(messages) && messages.length > 0) payload.messages = messages;
    if (model) payload.model = model;
  }
  const response = await api.post('/ai/chat', payload);
  return response.data;
};

export const generateItinerary = async (preferences) => {
  const response = await api.post('/ai/itinerary', preferences);
  return response.data;
};

export const submitAIFeedback = async (feedbackData) => {
  const response = await api.post('/ai/feedback', feedbackData);
  return response.data;
};

export const getAIModelStats = async () => {
  const response = await api.get('/ai/model-stats');
  return response.data;
};

// Trips APIs
export const createTrip = async (tripData) => {
  const response = await api.post('/trips', tripData);
  return response.data;
};

export const getTrips = async (params = {}) => {
  const response = await api.get('/trips', { params });
  return response.data;
};

export const getTrip = async (id) => {
  const response = await api.get(`/trips/${id}`);
  return response.data;
};

export const updateTrip = async (id, tripData) => {
  const response = await api.put(`/trips/${id}`, tripData);
  return response.data;
};

export const deleteTrip = async (id) => {
  const response = await api.delete(`/trips/${id}`);
  return response.data;
};

// Saved Places APIs
export const savePlaces = async (placeData) => {
  const response = await api.post('/saved-places', placeData);
  return response.data;
};

export const getSavedPlaces = async (params = {}) => {
  const response = await api.get('/saved-places', { params });
  return response.data;
};

export const deleteSavedPlace = async (id) => {
  const response = await api.delete(`/saved-places/${id}`);
  return response.data;
};

// Authentication & Profile APIs
export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const register = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const getProfile = async () => {
  const response = await api.get('/auth/profile');
  return response.data;
};

export default api;
