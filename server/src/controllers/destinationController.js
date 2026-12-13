import geoapifyService from '../services/geoapifyService.js';
import { AppError } from '../middleware/errorHandler.js';

export const getNearbyDestinations = async (req, res, next) => {
  try {
    const rawLat = req.query.lat;
    const rawLon = req.query.lon ?? req.query.lng;

    if (rawLat === undefined || rawLon === undefined || rawLat === '' || rawLon === '') {
      return next(new AppError('Latitude (lat) and longitude (lon) query parameters are required.', 400));
    }

    const lat = Number(rawLat);
    const lon = Number(rawLon);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return next(new AppError('Invalid latitude. Must be a number between -90 and 90.', 400));
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      return next(new AppError('Invalid longitude. Must be a number between -180 and 180.', 400));
    }

    const radius = req.query.radius ? Number(req.query.radius) : 25000;
    const limit = req.query.limit ? Number(req.query.limit) : 16;
    const refresh = req.query.refresh === 'true';

    const result = await geoapifyService.getNearbyDestinations({
      lat,
      lon,
      radius,
      limit,
      refresh
    });

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const searchDestinations = async (req, res, next) => {
  try {
    const city = (req.query.city || req.query.q || '').trim();
    if (!city) {
      return next(new AppError('City query parameter (?city=...) is required.', 400));
    }

    const radius = req.query.radius ? Number(req.query.radius) : 25000;
    const limit = req.query.limit ? Number(req.query.limit) : 16;
    const refresh = req.query.refresh === 'true';

    const result = await geoapifyService.searchDestinationsByCity({
      city,
      radius,
      limit,
      refresh
    });

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const reverseGeocodeLocation = async (req, res, next) => {
  try {
    const rawLat = req.query.lat;
    const rawLon = req.query.lon ?? req.query.lng;

    const lat = Number(rawLat);
    const lon = Number(rawLon);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      return next(new AppError('Valid lat and lon parameters are required.', 400));
    }

    const location = await geoapifyService.reverseGeocode(lat, lon);
    res.status(200).json({
      success: true,
      data: { location }
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getNearbyDestinations,
  searchDestinations,
  reverseGeocodeLocation
};
