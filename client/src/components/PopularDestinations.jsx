import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  MapPin,
  Navigation,
  Search,
  RefreshCw,
  Star,
  ChevronRight,
  ArrowRight,
  AlertCircle,
  Edit3,
  X,
  Landmark
} from 'lucide-react';
import { useLocation as useUserLocation } from '../context/LocationContext';
import { getNearbyDestinations, searchDestinationsByCity } from '../services/api';
import EmptyState from './ui/EmptyState';

const QUICK_CITIES = ['Varanasi', 'Jaipur', 'Delhi', 'Goa', 'Udaipur', 'Mumbai', 'Rishikesh'];
const RADIUS_OPTIONS = [10, 25, 50, 100];
const DEFAULT_CITY = 'Delhi';

function DestinationCard({ dest, radiusKm = 25 }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(dest.imageUrl) && !imageFailed;

  const exploreParams = new URLSearchParams({
    destination: dest.name,
    radius: String(radiusKm),
  });
  if (typeof dest.lat === 'number' && typeof dest.lng === 'number') {
    exploreParams.set('lat', String(dest.lat));
    exploreParams.set('lng', String(dest.lng));
  }

  const destId = dest.id || dest._id;
  const locationLine = [dest.city, dest.state].filter(Boolean).join(', ') || dest.address || 'India';
  const hasReliableRating = typeof dest.rating === 'number' && Number.isFinite(dest.rating) && dest.rating > 0;

  return (
    <div className="group relative bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1.5 flex flex-col border border-slate-100">
      {/* Destination Image or Beautiful Default Placeholder */}
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#1e3a5f] via-[#0284c7] to-[#0ea5e9]">
        {showImage ? (
          <img
            src={dest.imageUrl}
            alt={dest.name}
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/90 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mb-2 border border-white/25">
              <Landmark className="w-6 h-6 text-sky-100" />
            </div>
            <span className="text-xs font-semibold text-sky-100/90 line-clamp-1">
              {dest.category || 'Destination'}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/25 pointer-events-none" />

        {/* Overlay Badges & Title */}
        <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-white text-xs font-semibold tracking-wide border border-white/20 truncate">
              {dest.category || 'Attraction'}
            </span>

            {hasReliableRating && (
              <div className="flex items-center gap-1 bg-black/45 backdrop-blur-md px-2 py-0.5 rounded-lg text-white text-xs font-bold border border-white/10 shrink-0">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                <span>{dest.rating.toFixed(1)}</span>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-lg font-bold text-white tracking-tight drop-shadow-sm group-hover:text-sky-200 transition line-clamp-1">
              {dest.name}
            </h3>
            <p className="text-xs text-white/85 font-medium flex items-center gap-1 line-clamp-1 mt-0.5">
              <MapPin className="w-3 h-3 shrink-0 text-sky-300" />
              <span className="truncate">{locationLine}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {typeof dest.distanceKm === 'number' && Number.isFinite(dest.distanceKm) && (
            <div className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-0.5 rounded-full mb-2.5">
              <Navigation className="w-3 h-3 text-teal-600" />
              <span>{dest.distanceKm.toFixed(1)} km away</span>
            </div>
          )}

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
            {dest.description || `Discover ${dest.name} in ${locationLine}.`}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-semibold">
          {destId && (
            <Link
              to={`/places/${destId}`}
              state={{ placeData: { ...dest, lng: dest.lng ?? dest.lon, distance: dest.distanceKm } }}
              className="text-slate-600 hover:text-[#1e3a5f] transition"
            >
              Details
            </Link>
          )}
          <Link
            to={`/explore?${exploreParams.toString()}`}
            className="inline-flex items-center gap-1 text-[#0ea5e9] group-hover:text-[#1e3a5f] transition ml-auto"
          >
            <span>Explore Attractions</span>
            <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PopularDestinations() {
  const {
    currentLocation,
    locationInfo,
    locationError,
    locationLoading,
    searchRadiusKm,
    setSearchRadiusKm,
    requestLocation,
    setManualCityLocation
  } = useUserLocation();

  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [activeMode, setActiveMode] = useState('default'); // 'gps' | 'city' | 'default'
  const [activeLocationLabel, setActiveLocationLabel] = useState('');
  const [attribution, setAttribution] = useState(null);
  const [sourceInfo, setSourceInfo] = useState(null);

  // Manual City Search / Change Location Controls
  const [showChangeLocation, setShowChangeLocation] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);

  const lastFetchKeyRef = useRef('');

  const fetchByGps = useCallback(
    async (lat, lon, refresh = false, radiusKm = searchRadiusKm) => {
      const fetchKey = `gps:${lat.toFixed(3)},${lon.toFixed(3)}:${radiusKm}`;
      if (!refresh && lastFetchKeyRef.current === fetchKey) {
        return;
      }
      lastFetchKeyRef.current = fetchKey;
      setLoading(true);
      setApiError(null);

      try {
        const res = await getNearbyDestinations({ lat, lon, radius: radiusKm * 1000, limit: 12, refresh });
        const data = res?.data || res || {};
        const list = (Array.isArray(data.destinations) ? data.destinations : [])
          .filter((d) => typeof d.distanceKm !== 'number' || d.distanceKm <= radiusKm);
        setDestinations(list);
        setActiveMode('gps');
        setAttribution(data.attribution || null);
        setSourceInfo({ source: data.source, isConfigured: data.isConfigured });

        const locLabel = data.location?.label || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
        setActiveLocationLabel(locLabel);
      } catch (err) {
        console.error('Failed to load nearby destinations:', err);
        lastFetchKeyRef.current = '';
        setApiError(err?.response?.data?.message || 'Unable to load nearby destinations right now.');
      } finally {
        setLoading(false);
      }
    },
    [searchRadiusKm]
  );

  const fetchByCity = useCallback(async (cityName, refresh = false, syncToGlobalContext = true, radiusKm = searchRadiusKm) => {
    const cleanCity = String(cityName || '').trim();
    if (!cleanCity) return;

    lastFetchKeyRef.current = `city:${cleanCity.toLowerCase()}:${radiusKm}`;
    setLoading(true);
    setApiError(null);
    setSelectedCity(cleanCity);

    try {
      const res = await searchDestinationsByCity({ city: cleanCity, radius: radiusKm * 1000, limit: 12, refresh });
      const data = res?.data || res || {};
      const list = (Array.isArray(data.destinations) ? data.destinations : [])
        .filter((d) => typeof d.distanceKm !== 'number' || d.distanceKm <= radiusKm);
      setDestinations(list);
      setActiveMode('city');
      setAttribution(data.attribution || null);
      setSourceInfo({ source: data.source, isConfigured: data.isConfigured });

      const loc = data.location;
      const label = loc?.label || cleanCity;
      setActiveLocationLabel(label);
      if (loc && syncToGlobalContext) {
        setManualCityLocation(loc);
      }
    } catch (err) {
      console.error('Failed to search city destinations:', err);
      setApiError(err?.response?.data?.message || `Unable to load destinations for "${cleanCity}".`);
    } finally {
      setLoading(false);
    }
  }, [setManualCityLocation, searchRadiusKm]);

  // Initial load & automatic GPS check
  useEffect(() => {
    if (currentLocation?.lat && currentLocation?.lng && !currentLocation.isManual) {
      fetchByGps(currentLocation.lat, currentLocation.lng, false, searchRadiusKm);
      return;
    }

    let cancelled = false;
    const init = async () => {
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          if (perm.state === 'granted' && !cancelled) {
            try {
              const loc = await requestLocation();
              if (loc?.lat && loc?.lng && !cancelled) {
                await fetchByGps(loc.lat, loc.lng, false, searchRadiusKm);
                return;
              }
            } catch {
              // fallback to default city below
            }
          }
        } catch {
          // Permissions API unsupported; load default destinations
        }
      }

      if (!cancelled) {
        // Silent default city view does NOT overwrite global GPS location
        await fetchByCity(DEFAULT_CITY, false, false, searchRadiusKm);
      }
    };

    init();
    return () => {
      cancelled = true;
    };
    // Run only once on mount; live GPS and radius updates handled by effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatically fetch nearby destinations whenever GPS location or shared radius updates
  useEffect(() => {
    if (currentLocation?.lat && currentLocation?.lng && !currentLocation.isManual) {
      fetchByGps(currentLocation.lat, currentLocation.lng, false, searchRadiusKm);
    } else if (activeMode === 'city' && selectedCity && lastFetchKeyRef.current) {
      fetchByCity(selectedCity, false, currentLocation?.isManual || false, searchRadiusKm);
    }
  }, [currentLocation, searchRadiusKm, activeMode, selectedCity, fetchByGps, fetchByCity]);

  useEffect(() => {
    if (locationInfo?.label && activeMode === 'gps' && !locationInfo.isManual) {
      setActiveLocationLabel(locationInfo.label);
    }
  }, [locationInfo, activeMode]);

  const handleEnableGps = async () => {
    try {
      const loc = await requestLocation();
      if (loc?.lat && loc?.lng) {
        setShowChangeLocation(false);
        await fetchByGps(loc.lat, loc.lng, true, searchRadiusKm);
      }
    } catch {
      // locationError from context is shown cleanly; keep change location accessible
      setShowChangeLocation(true);
    }
  };

  const handleManualCitySubmit = (e) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    fetchByCity(cityInput.trim(), false, true, searchRadiusKm);
    setCityInput('');
    setShowChangeLocation(false);
  };

  const handleRefresh = () => {
    if (activeMode === 'gps' && currentLocation?.lat && currentLocation?.lng && !currentLocation.isManual) {
      fetchByGps(currentLocation.lat, currentLocation.lng, true, searchRadiusKm);
    } else {
      fetchByCity(selectedCity || DEFAULT_CITY, true, Boolean(currentLocation?.isManual), searchRadiusKm);
    }
  };

  const handleRetry = () => {
    if (activeMode === 'gps' && currentLocation?.lat && currentLocation?.lng && !currentLocation.isManual) {
      fetchByGps(currentLocation.lat, currentLocation.lng, true, searchRadiusKm);
    } else {
      fetchByCity(selectedCity || DEFAULT_CITY, true, Boolean(currentLocation?.isManual), searchRadiusKm);
    }
  };

  const exploreMapUrl = currentLocation?.lat && currentLocation?.lng
    ? `/explore?destination=${encodeURIComponent(currentLocation.isManual ? (activeLocationLabel || selectedCity) : 'Current Location')}&lat=${currentLocation.lat}&lng=${currentLocation.lng}&radius=${searchRadiusKm}`
    : `/explore?destination=${encodeURIComponent(selectedCity || DEFAULT_CITY)}&radius=${searchRadiusKm}`;

  return (
    <section id="popular-destinations" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0ea5e9] mb-2">
            <Compass className="w-4 h-4" />
            <span>
              {activeMode === 'gps' ? 'Near Your Location' : 'Discover Destinations'}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1e3a5f] tracking-tight">
            Popular Destinations
          </h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base max-w-xl">
            {activeMode === 'gps'
              ? `Live tourist attractions, viewpoints, parks, and natural gems within ${searchRadiusKm} km of your current GPS location.`
              : `Explore top attractions, historic sights, parks, and viewpoints within ${searchRadiusKm} km — enable GPS or search any city.`}
          </p>
        </div>

        {/* Location Status, Radius & Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Shared Search Radius Selector */}
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
            <span className="text-slate-400 mr-0.5">Radius:</span>
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setSearchRadiusKm(km)}
                className={`px-2 py-0.5 rounded-lg transition cursor-pointer ${
                  searchRadiusKm === km
                    ? 'bg-[#1e3a5f] text-white'
                    : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                {km}km
              </button>
            ))}
          </div>
          {/* Current Location Pill */}
          {activeLocationLabel && (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-[#1e3a5f]">
              <MapPin className="w-3.5 h-3.5 text-[#0ea5e9] shrink-0" />
              <span className="max-w-[200px] truncate">{activeLocationLabel}</span>
            </div>
          )}

          {/* Enable / Use My GPS Location */}
          <button
            type="button"
            onClick={handleEnableGps}
            disabled={locationLoading || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white text-xs font-semibold shadow-sm transition active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <Navigation className={`w-3.5 h-3.5 ${locationLoading ? 'animate-spin' : ''}`} />
            <span>{locationLoading ? 'Detecting GPS...' : activeMode === 'gps' ? 'Update GPS' : 'Use My Location'}</span>
          </button>

          {/* Change Location (Manual Search Toggle) */}
          <button
            type="button"
            onClick={() => setShowChangeLocation((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#0ea5e9]" />
            <span>Change Location</span>
          </button>

          {/* Refresh Nearby */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold shadow-2xs transition disabled:opacity-50 cursor-pointer"
            title="Refresh destinations"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0ea5e9]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            to={exploreMapUrl}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0ea5e9] hover:text-[#1e3a5f] transition ml-1"
          >
            <span>Explore Map</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Location Error Banner (e.g. GPS Permission Denied) */}
      {locationError && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-amber-900 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{locationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowChangeLocation(true)}
            className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
          >
            Search City Manually
          </button>
        </div>
      )}

      {/* Manual City Search Panel */}
      {showChangeLocation && (
        <div className="mb-8 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Search Any City Manually
            </span>
            <button
              type="button"
              onClick={() => setShowChangeLocation(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Close location search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleManualCitySubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Enter city name (e.g. Varanasi, Jaipur, Mumbai, Manali)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]"
              />
            </div>
            <button
              type="submit"
              disabled={!cityInput.trim() || loading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              Search City
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Popular Cities:</span>
            {QUICK_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  fetchByCity(city, false, true, searchRadiusKm);
                  setShowChangeLocation(false);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  selectedCity.toLowerCase() === city.toLowerCase() && activeMode === 'city'
                    ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                    : 'bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-[#0ea5e9] border-slate-200'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Content States: Loading Skeleton / API Error / Empty / Destinations Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-label="Loading destinations">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm animate-pulse">
              <div className="h-48 w-full bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-3 bg-slate-200 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-4/5" />
                <div className="pt-3 border-t border-slate-100 h-4 bg-slate-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : apiError ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto shadow-sm space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Could Not Load Destinations</h3>
            <p className="mt-1 text-sm text-slate-600">{apiError}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => setShowChangeLocation(true)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
            >
              Search Another City
            </button>
          </div>
        </div>
      ) : destinations.length === 0 ? (
        <EmptyState
          title={`No destinations found within ${searchRadiusKm} km`}
          description={`We couldn't find tourist attractions within ${searchRadiusKm} km of this location.${searchRadiusKm < 100 ? ' Expand your radius or search another city.' : ' Try searching another city.'}`}
          actionText={searchRadiusKm < 100 ? `Widen to ${searchRadiusKm < 25 ? 25 : searchRadiusKm < 50 ? 50 : 100} km` : 'Search Another City'}
          onAction={() => {
            if (searchRadiusKm < 100) {
              setSearchRadiusKm(searchRadiusKm < 25 ? 25 : searchRadiusKm < 50 ? 50 : 100);
            } else {
              setShowChangeLocation(true);
            }
          }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {destinations.map((dest) => (
              <DestinationCard key={dest.id || `${dest.name}-${dest.lat}`} dest={dest} radiusKm={searchRadiusKm} />
            ))}
          </div>

          {/* Geoapify / Attribution & Fallback Note */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              {attribution || 'Showing curated destination highlights'}
            </span>
            {sourceInfo && !sourceInfo.isConfigured && (
              <span>
                Add <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">GEOAPIFY_API_KEY</code> in <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">server/.env</code> for live Geoapify places.
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
