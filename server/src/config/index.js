import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tripnest_ai',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  geoapifyApiKey: (process.env.GEOAPIFY_API_KEY || '').trim(),
  jwtSecret: process.env.JWT_SECRET || 'tripnest_development_jwt_secret_key_2026_super_secure',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
  isDemoMode: !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'replace_with_your_key' || process.env.GEMINI_API_KEY.trim() === ''
};

export default config;
