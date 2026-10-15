import SavedPlace from '../models/SavedPlace.js';
import { AppError } from '../middleware/errorHandler.js';
import { isDatabaseConnected } from '../config/db.js';

// In-memory saved places store for offline/demo mode
const inMemorySavedPlaces = new Map();

export const savePlace = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { provider = 'demo', providerPlaceId, name, category, coordinates, address, externalUrl, imageUrl } = req.body;

    if (isDatabaseConnected()) {
      const existing = await SavedPlace.findOne({ userId, providerPlaceId });
      if (existing) {
        return res.status(200).json({
          success: true,
          message: 'Place is already saved in your bookmarks',
          data: { savedPlace: existing }
        });
      }

      const savedPlace = await SavedPlace.create({
        userId,
        provider,
        providerPlaceId,
        name,
        category,
        coordinates,
        address,
        externalUrl,
        imageUrl
      });

      return res.status(201).json({
        success: true,
        message: 'Place saved successfully',
        data: { savedPlace }
      });
    }

    // In-memory fallback
    const key = `${userId}-${providerPlaceId}`;
    if (inMemorySavedPlaces.has(key)) {
      return res.status(200).json({
        success: true,
        message: 'Place is already saved in your bookmarks (Demo Mode)',
        data: { savedPlace: inMemorySavedPlaces.get(key) }
      });
    }

    const mockId = `saved-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const mockSaved = {
      _id: mockId,
      id: mockId,
      userId,
      provider,
      providerPlaceId,
      name,
      category,
      coordinates,
      address,
      externalUrl,
      imageUrl,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemorySavedPlaces.set(key, mockSaved);

    res.status(201).json({
      success: true,
      message: 'Place saved successfully (Demo Mode)',
      data: { savedPlace: mockSaved }
    });
  } catch (error) {
    next(error);
  }
};

export const getSavedPlaces = async (req, res, next) => {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDatabaseConnected()) {
      const savedPlaces = await SavedPlace.find({ userId }).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        count: savedPlaces.length,
        data: { savedPlaces }
      });
    }

    // In-memory fallback
    const places = Array.from(inMemorySavedPlaces.values())
      .filter((p) => (p.userId ? p.userId.toString() : '') === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({
      success: true,
      count: places.length,
      data: { savedPlaces: places }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSavedPlace = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDatabaseConnected()) {
      const place = await SavedPlace.findById(id);
      if (!place) {
        return next(new AppError('Saved place not found', 404));
      }
      if (place.userId.toString() !== userId) {
        return next(new AppError('Not authorized to remove this saved place', 403));
      }

      await SavedPlace.findByIdAndDelete(id);

      return res.status(200).json({
        success: true,
        message: 'Place removed from saved places'
      });
    }

    // In-memory fallback
    let foundKey = null;
    for (const [k, p] of inMemorySavedPlaces.entries()) {
      if (p._id === id || p.id === id) {
        if ((p.userId ? p.userId.toString() : '') !== userId) {
          return next(new AppError('Not authorized to remove this saved place', 403));
        }
        foundKey = k;
        break;
      }
    }

    if (!foundKey) {
      return next(new AppError('Saved place not found', 404));
    }

    inMemorySavedPlaces.delete(foundKey);

    res.status(200).json({
      success: true,
      message: 'Place removed from saved places (Demo Mode)'
    });
  } catch (error) {
    next(error);
  }
};

export default {
  savePlace,
  getSavedPlaces,
  deleteSavedPlace
};
