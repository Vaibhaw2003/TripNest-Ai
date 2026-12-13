import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import User from '../models/User.js';
import { isDatabaseConnected } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

// In-memory demo fallback storage when MongoDB is not connected
const inMemoryUsers = new Map();

// Seed a default demo traveler
const defaultDemoPasswordHash = bcrypt.hashSync('password123', 10);
const defaultDemoUser = {
  _id: 'demo-user-12345',
  id: 'demo-user-12345',
  name: 'Demo Traveler',
  email: 'demo@tripnest.ai',
  passwordHash: defaultDemoPasswordHash,
  preferences: {
    budget: 50000,
    interests: ['heritage', 'culture', 'food'],
    travelStyle: 'standard'
  },
  createdAt: new Date(),
  updatedAt: new Date(),
  toJSON() {
    const copy = { ...this };
    delete copy.passwordHash;
    return copy;
  }
};
inMemoryUsers.set(defaultDemoUser.email, defaultDemoUser);
inMemoryUsers.set(defaultDemoUser.id, defaultDemoUser);

export class AuthService {
  /**
   * Generate JWT token for user
   */
  generateToken(user) {
    const payload = {
      id: user._id ? user._id.toString() : user.id,
      name: user.name,
      email: user.email,
      preferences: user.preferences
    };

    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn
    });
  }

  /**
   * Register a new user
   */
  async register({ name, email, password, preferences = {} }) {
    const normalizedEmail = email.toLowerCase().trim();

    if (isDatabaseConnected()) {
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        throw new AppError('Email is already registered. Please log in instead.', 409);
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const newUser = await User.create({
        name,
        email: normalizedEmail,
        passwordHash,
        preferences
      });

      const token = this.generateToken(newUser);
      return {
        user: newUser.toJSON(),
        token
      };
    }

    // In-memory fallback
    if (inMemoryUsers.has(normalizedEmail)) {
      throw new AppError('Email is already registered in demo mode. Please log in instead.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = `demo-user-${Date.now()}`;
    const userObj = {
      _id: userId,
      id: userId,
      name,
      email: normalizedEmail,
      passwordHash,
      preferences: {
        budget: preferences.budget ?? 50000,
        interests: preferences.interests ?? [],
        travelStyle: preferences.travelStyle ?? 'standard'
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      toJSON() {
        const copy = { ...this };
        delete copy.passwordHash;
        return copy;
      }
    };

    inMemoryUsers.set(normalizedEmail, userObj);
    inMemoryUsers.set(userId, userObj);

    const token = this.generateToken(userObj);
    return {
      user: userObj.toJSON(),
      token
    };
  }

  /**
   * Authenticate user with email and password
   */
  async login({ email, password }) {
    const normalizedEmail = email.toLowerCase().trim();

    if (normalizedEmail === defaultDemoUser.email) {
      const isMatch = await bcrypt.compare(password, defaultDemoUser.passwordHash);
      if (isMatch) {
        const token = this.generateToken(defaultDemoUser);
        return {
          user: defaultDemoUser.toJSON(),
          token
        };
      }
    }

    if (isDatabaseConnected()) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        throw new AppError('Invalid email or password', 401);
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        throw new AppError('Invalid email or password', 401);
      }

      const token = this.generateToken(user);
      return {
        user: user.toJSON(),
        token
      };
    }

    // In-memory fallback
    const user = inMemoryUsers.get(normalizedEmail);
    if (!user) {
      throw new AppError('Invalid email or password (Demo Mode)', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password (Demo Mode)', 401);
    }

    const token = this.generateToken(user);
    return {
      user: typeof user.toJSON === 'function' ? user.toJSON() : user,
      token
    };
  }

  /**
   * Find user by id
   */
  async getUserById(id) {
    if (id === defaultDemoUser.id) {
      return defaultDemoUser;
    }
    if (isDatabaseConnected()) {
      return User.findById(id);
    }
    return inMemoryUsers.get(id) || null;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId, updateData) {
    if (isDatabaseConnected()) {
      const user = await User.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (updateData.name) user.name = updateData.name;
      if (updateData.preferences) {
        user.preferences = {
          ...user.preferences,
          ...updateData.preferences
        };
      }

      await user.save();
      return user.toJSON();
    }

    // In-memory fallback
    const user = inMemoryUsers.get(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (updateData.name) user.name = updateData.name;
    if (updateData.preferences) {
      user.preferences = {
        ...user.preferences,
        ...updateData.preferences
      };
    }
    user.updatedAt = new Date();

    return typeof user.toJSON === 'function' ? user.toJSON() : user;
  }
}

export const authService = new AuthService();
export default authService;
