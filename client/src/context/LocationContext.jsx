import React, { createContext, useContext, useState, useCallback } from 'react';

const LocationContext = createContext(null);

export const LocationProvider = ({ children }) => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);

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
          };
          setCurrentLocation(loc);
          setLocationLoading(false);
          resolve(loc);
        },
        (error) => {
          let message = 'Unable to retrieve your location.';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location access was denied. Please allow location access in your browser settings.';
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

  const clearLocation = useCallback(() => {
    setCurrentLocation(null);
    setLocationError(null);
    setLocationLoading(false);
  }, []);

  const value = {
    // Exact requested names
    currentLocation,
    locationError,
    locationLoading,
    requestLocation,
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
