import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { AppError } from './errorHandler.js';
import User from '../models/User.js';
import { isDatabaseConnected } from '../config/db.js';

export const requireAuth = async (req, res, next) => {
  try {
    let token = null;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('You are not logged in. Please provide a Bearer token.', 401));
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    if (isDatabaseConnected()) {
      if (decoded.id === 'demo-user-12345') {
        req.user = {
          _id: decoded.id,
          id: decoded.id,
          name: decoded.name || 'Demo Traveler',
          email: decoded.email || 'demo@tripnest.ai',
          preferences: decoded.preferences || { budget: 50000, interests: ['heritage', 'food'], travelStyle: 'standard' }
        };
        return next();
      }
      const currentUser = await User.findById(decoded.id);
      if (!currentUser) {
        return next(
          new AppError('The user belonging to this token no longer exists.', 401)
        );
      }
      req.user = currentUser;
    } else {
      // In-memory / demo mode fallback
      req.user = {
        _id: decoded.id,
        id: decoded.id,
        name: decoded.name || 'Demo Traveler',
        email: decoded.email || 'demo@tripnest.ai',
        preferences: decoded.preferences || { budget: 50000, interests: ['heritage', 'food'], travelStyle: 'standard' }
      };
    }

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(error);
    }
    return next(new AppError('Authentication failed', 401));
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    let token = null;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    if (isDatabaseConnected()) {
      const currentUser = await User.findById(decoded.id);
      req.user = currentUser || null;
    } else {
      req.user = {
        _id: decoded.id,
        id: decoded.id,
        name: decoded.name || 'Demo Traveler',
        email: decoded.email || 'demo@tripnest.ai',
        preferences: decoded.preferences || {}
      };
    }

    next();
  } catch (error) {
    // For optional auth, ignore invalid token errors and continue as unauthenticated
    req.user = null;
    next();
  }
};

export default {
  requireAuth,
  optionalAuth
};
