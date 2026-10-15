import mongoose from 'mongoose';
import config from './index.js';

let isConnected = false;
let retryCount = 0;
const MAX_RETRIES = 3;
const RETRY_INTERVAL_MS = 3000;

export const connectDB = async () => {
  if (!config.mongoUri) {
    console.warn('[DB] MONGODB_URI is not set. Operating in in-memory / demo mode.');
    isConnected = false;
    return false;
  }

  mongoose.connection.on('connected', () => {
    isConnected = true;
    console.log('[DB] MongoDB connected successfully');
  });

  mongoose.connection.on('error', (err) => {
    isConnected = false;
    console.warn(`[DB] MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('[DB] MongoDB disconnected. Falling back to demo mode.');
  });

  const attemptConnect = async () => {
    try {
      await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000
      });
      isConnected = true;
      retryCount = 0;
      return true;
    } catch (error) {
      retryCount++;
      console.warn(`[DB] Connection attempt ${retryCount}/${MAX_RETRIES} failed: ${error.message}`);
      
      if (retryCount < MAX_RETRIES) {
        console.log(`[DB] Retrying connection in ${RETRY_INTERVAL_MS / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_INTERVAL_MS));
        return attemptConnect();
      }

      console.warn('[DB] Max retries reached. Server will continue in demo/fallback mode without MongoDB.');
      isConnected = false;
      return false;
    }
  };

  return attemptConnect();
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    console.log('[DB] MongoDB connection closed');
  }
};

export const isDatabaseConnected = () => {
  return isConnected && mongoose.connection.readyState === 1;
};

export default {
  connectDB,
  disconnectDB,
  isDatabaseConnected
};
