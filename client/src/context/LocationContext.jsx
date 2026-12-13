import React, { createContext, useContext, useState, useCallback } from 'react';
import { reverseGeocodeCoords } from '../services/api';

const LocationContext = createContext(null);

export const LocationProvider = ({ children }) => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationInfo, setLocationInfo] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [searchRadiusKm, setSearchRadiusKmState] = useState(25);

  const setSearchRadiusKm = useCallback((radius) => {
    const num = Number(radius);
    if (Number.isFinite(num)) {
      setSearchRadiusKmState(Math.min(100, Math.max(2, num)));
    }
  }, []);

  const requestLocation = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !navigator.geolocation) {
        const errorMsg = 'Geolocation is not supported by your browser.';
        setLocationError(errorMsg);
        reject(new Error(errorMsg));
        return;
      }

      setLocationLoading(true);
      setLocationError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            isManual: false,
          };
          setCurrentLocation(loc);
          setLocationLoading(false);

          // Resolve city/region asynchronously without blocking GPS completion
          reverseGeocodeCoords(loc.lat, loc.lng)
            .then((res) => {
              const info = res?.data?.location || res?.location;
              if (info) {
                setLocationInfo({ ...info, isManual: false });
              }
            })
            .catch(() => {
              // Keep coordinates even if reverse geocode fails
            });

          resolve(loc);
        },
        (error) => {
          let message = 'Unable to retrieve your location.';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location access was denied. You can search a city manually instead.';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Location information is currently unavailable.';
              break;
            case error.TIMEOUT:
              message = 'The request to get your location timed out.';
              break;
            default:
              message = error.message || message;
          }
          setLocationError(message);
          setLocationLoading(false);
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  }, []);

  const setManualCityLocation = useCallback((info) => {
    if (!info) return;
    setLocationError(null);
    setLocationInfo({
      city: info.city || '',
      state: info.state || '',
      country: info.country || '',
      label: info.label || [info.city, info.state].filter(Boolean).join(', '),
      isManual: true,
    });
    if (typeof info.lat === 'number' && typeof info.lon === 'number') {
      setCurrentLocation({ lat: info.lat, lng: info.lon, isManual: true });
    }
  }, []);

  const clearLocation = useCallback(() => {
    setCurrentLocation(null);
    setLocationInfo(null);
    setLocationError(null);
    setLocationLoading(false);
  }, []);

  const value = {
    currentLocation,
    locationInfo,
    locationError,
    locationLoading,
    searchRadiusKm,
    setSearchRadiusKm,
    requestLocation,
    setManualCityLocation,
    setLocationInfo,
    clearLocation,
    // Aliases for compatibility
    location: currentLocation,
    loading: locationLoading,
    error: locationError,
    setLocation: setCurrentLocation,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export default LocationContext;
