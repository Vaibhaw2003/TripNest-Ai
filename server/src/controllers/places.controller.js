import placesService from '../services/places.service.js';
import { AppError } from '../middleware/errorHandler.js';

export const getNearbyPlaces = async (req, res, next) => {
  try {
    const { lat, lng, radius, category } = req.query;
    const places = await placesService.getNearbyPlaces(lat, lng, radius, category);

    res.status(200).json({
      success: true,
      count: places.length,
      data: {
        places
      }
    });
  } catch (error) {
    next(error);
  }
};

export const searchPlaces = async (req, res, next) => {
  try {
    const { q, category, limit } = req.query;
    const places = await placesService.searchPlaces(q, category, limit);

    res.status(200).json({
      success: true,
      count: places.length,
      data: {
        places
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getPlaceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const place = await placesService.getPlaceById(id);

    if (!place) {
      return next(new AppError(`Place not found with ID: ${id}`, 404));
    }

    res.status(200).json({
      success: true,
      data: {
        place
      }
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getNearbyPlaces,
  searchPlaces,
  getPlaceById
};
