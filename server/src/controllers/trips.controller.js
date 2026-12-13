import Trip from '../models/Trip.js';
import { AppError } from '../middleware/errorHandler.js';
import { isDatabaseConnected } from '../config/db.js';

// In-memory trips store for offline/demo mode
const inMemoryTrips = new Map();

export const createTrip = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const tripData = {
      ...req.body,
      userId
    };

    if (isDatabaseConnected()) {
      const trip = await Trip.create(tripData);
      return res.status(201).json({
        success: true,
        message: 'Trip created successfully',
        data: { trip }
      });
    }

    // In-memory fallback
    const mockId = `trip-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const mockTrip = {
      _id: mockId,
      id: mockId,
      ...tripData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemoryTrips.set(mockId, mockTrip);

    res.status(201).json({
      success: true,
      message: 'Trip created successfully (Demo Mode)',
      data: { trip: mockTrip }
    });
  } catch (error) {
    next(error);
  }
};

export const getTrips = async (req, res, next) => {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDatabaseConnected()) {
      const trips = await Trip.find({ userId }).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        count: trips.length,
        data: { trips }
      });
    }

    // In-memory fallback
    const userTrips = Array.from(inMemoryTrips.values())
      .filter((t) => (t.userId ? t.userId.toString() : '') === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({
      success: true,
      count: userTrips.length,
      data: { trips: userTrips }
    });
  } catch (error) {
    next(error);
  }
};

export const getTrip = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDatabaseConnected()) {
      const trip = await Trip.findById(id);
      if (!trip) {
        return next(new AppError('Trip not found', 404));
      }
      if (trip.userId.toString() !== userId) {
        return next(new AppError('Not authorized to access this trip', 403));
      }

      return res.status(200).json({
        success: true,
        data: { trip }
      });
    }

    // In-memory fallback
    const trip = inMemoryTrips.get(id);
    if (!trip) {
      return next(new AppError('Trip not found', 404));
    }
    if ((trip.userId ? trip.userId.toString() : '') !== userId) {
      return next(new AppError('Not authorized to access this trip', 403));
    }

    res.status(200).json({
      success: true,
      data: { trip }
    });
  } catch (error) {
    next(error);
  }
};

export const updateTrip = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDatabaseConnected()) {
      const existingTrip = await Trip.findById(id);
      if (!existingTrip) {
        return next(new AppError('Trip not found', 404));
      }
      if (existingTrip.userId.toString() !== userId) {
        return next(new AppError('Not authorized to update this trip', 403));
      }

      const updatedTrip = await Trip.findByIdAndUpdate(id, req.body, {
        returnDocument: 'after',
        runValidators: true
      });

      return res.status(200).json({
        success: true,
        message: 'Trip updated successfully',
        data: { trip: updatedTrip }
      });
    }

    // In-memory fallback
    const trip = inMemoryTrips.get(id);
    if (!trip) {
      return next(new AppError('Trip not found', 404));
    }
    if ((trip.userId ? trip.userId.toString() : '') !== userId) {
      return next(new AppError('Not authorized to update this trip', 403));
    }

    const updated = {
      ...trip,
      ...req.body,
      updatedAt: new Date()
    };
    inMemoryTrips.set(id, updated);

    res.status(200).json({
      success: true,
      message: 'Trip updated successfully (Demo Mode)',
      data: { trip: updated }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTrip = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDatabaseConnected()) {
      const trip = await Trip.findById(id);
      if (!trip) {
        return next(new AppError('Trip not found', 404));
      }
      if (trip.userId.toString() !== userId) {
        return next(new AppError('Not authorized to delete this trip', 403));
      }

      await Trip.findByIdAndDelete(id);

      return res.status(200).json({
        success: true,
        message: 'Trip deleted successfully'
      });
    }

    // In-memory fallback
    const trip = inMemoryTrips.get(id);
    if (!trip) {
      return next(new AppError('Trip not found', 404));
    }
    if ((trip.userId ? trip.userId.toString() : '') !== userId) {
      return next(new AppError('Not authorized to delete this trip', 403));
    }

    inMemoryTrips.delete(id);

    res.status(200).json({
      success: true,
      message: 'Trip deleted successfully (Demo Mode)'
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createTrip,
  getTrips,
  getTrip,
  updateTrip,
  deleteTrip
};
