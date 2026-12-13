import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  Search,
  MapPin,
  Filter,
  List,
  Map as MapIcon,
  Star,
  Compass,
  Sliders,
  X,
  Navigation,
  Heart,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Eye,
  Landmark,
  AlertCircle
} from 'lucide-react';
import { useLocation as useUserLocation } from '../context/LocationContext';
import { searchPlaces, getNearbyPlaces, savePlaces } from '../services/api';
import { formatCurrency, formatDistance, truncateText } from '../utils/formatters';
import { getPlaceImageUrl, fetchWikipediaPhoto } from '../services/imageService';

// Normalizes varied category strings (singular/plural/casing/aliases) to standard categories
export const normalizeCategory = (cat) => {
  if (!cat) return 'Attractions';
  const c = String(cat).toLowerCase().trim();
  if (['hotel', 'hotels', 'resort', 'stay', 'homestay', 'hostel', 'lodging'].includes(c)) return 'Hotels';
  if (['restaurant', 'restaurants', 'food', 'cafe', 'dining', 'eatery', 'bar'].includes(c)) return 'Restaurants';
  if (['temple', 'temples', 'spiritual', 'sacred site', 'ghat', 'gurdwara', 'mosque', 'church', 'shrine'].includes(c)) return 'Temples';
  if (['activity', 'activities', 'safari', 'rafting', 'adventure', 'tour', 'trek', 'sports', 'park', 'park & leisure', 'nature', 'nature & adventure', 'entertainment', 'garden'].includes(c)) return 'Activities';
  if (['attraction', 'attractions', 'historic sight', 'viewpoint', 'monument', 'museum', 'sight', 'heritage', 'palace', 'fort', 'destination'].includes(c)) return 'Attractions';
  return cat.charAt(0).toUpperCase() + cat.slice(1);
};

// Returns a verified price display ONLY if reliable price data is present (never invents prices)
export const getEstimatedRateDisplay = (place) => {
  const normCat = normalizeCategory(place?.category);

  if (place?.price !== undefined && place?.price !== null && typeof place.price === 'number' && !Number.isNaN(place.price)) {
    if (place.price === 0) {
      return 'Free Entry';
    }
    const formatted = formatCurrency(place.price);
    if (normCat === 'Hotels') return `${formatted} / night`;
    if (normCat === 'Restaurants') return `${formatted} / person`;
    if (normCat === 'Activities') return `${formatted} / person`;
    return `${formatted} entry`;
  }

  return 'Price not listed';
};

// Maps any place's price, priceRange, or priceLevel to a standard tier ('$', '$$', '$$$', '$$$$')
export const getPlaceTier = (p) => {
  if (p.priceLevel) return p.priceLevel;
  const range = p.priceRange;
  if (range === '₹') return '$';
  if (range === '₹₹') return '$$';
  if (range === '₹₹₹') return '$$$';
  if (range === '₹₹₹₹' || range === '₹₹₹₹₹') return '$$$$';
  if (range === 'Free') return '$';
  if (typeof p.price === 'number') {
    if (p.price <= 500) return '$';
    if (p.price <= 2000) return '$$';
    if (p.price <= 6000) return '$$$';
    return '$$$$';
  }
  return null;
};

// Custom Pin Icon using HTML & SVG to guarantee zero 404 asset issues
const createCustomPinIcon = (category, isSelected = false) => {
  const normCat = normalizeCategory(category);
  let bgColor = '#1e3a5f';
  if (normCat === 'Hotels') bgColor = '#0284c7';
  if (normCat === 'Restaurants') bgColor = '#ea580c';
  if (normCat === 'Attractions') bgColor = '#14b8a6';
  if (normCat === 'Activities') bgColor = '#7c3aed';
  if (normCat === 'Temples') bgColor = '#d97706';

  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="
        background-color: ${bgColor};
        color: white;
        width: ${isSelected ? '38px' : '32px'};
        height: ${isSelected ? '38px' : '32px'};
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 10px rgba(0,0,0,0.35);
        border: 2px solid #ffffff;
        transition: transform 0.2s;
      ">
        <div style="transform: rotate(45deg); display: flex; align-items: center; justify-content: center;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
        </div>
      </div>
    `,
    iconSize: isSelected ? [38, 38] : [32, 32],
    iconAnchor: isSelected ? [19, 38] : [16, 32],
    popupAnchor: [0, -32],
  });
};

// Component to dynamically re-center Leaflet map
function MapUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.lat && center.lng) {
      map.setView([center.lat, center.lng], zoom || 12, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

const CATEGORIES = ['All', 'Hotels', 'Restaurants', 'Attractions', 'Activities', 'Temples'];

const MOCK_PLACES = [
  {
    _id: 'pl-1',
    name: 'Hawa Mahal (Palace of Winds)',
    category: 'Attractions',
    city: 'Jaipur',
    location: { lat: 26.9239, lng: 75.8267 },
    rating: 4.8,
    reviewsCount: 1420,
    price: 200,
    priceLevel: '$$',
    distance: 2.1,
    description: 'Iconic five-story pink sandstone palace with 953 intricately carved jharokha honeycomb windows.',
    imageGradient: 'from-pink-600 via-rose-500 to-amber-600',
  },
  {
    _id: 'pl-2',
    name: 'The Oberoi Rajvilas',
    category: 'Hotels',
    city: 'Jaipur',
    location: { lat: 26.8812, lng: 75.8754 },
    rating: 4.9,
    reviewsCount: 890,
    price: 18500,
    priceLevel: '$$$$',
    distance: 7.4,
    description: 'Luxury resort set in 32 acres of lush gardens with royal tents, private pools, and Rajasthani dining.',
    imageGradient: 'from-blue-700 via-indigo-600 to-sky-700',
  },
  {
    _id: 'pl-3',
    name: 'Laxmi Mishthan Bhandar (LMB)',
    category: 'Restaurants',
    city: 'Jaipur',
    location: { lat: 26.9215, lng: 75.8242 },
    rating: 4.6,
    reviewsCount: 3100,
    price: 600,
    priceLevel: '$$',
    distance: 1.5,
    description: 'Legendary pure vegetarian restaurant famous for authentic Rajasthani Dal Baati Churma and Ghewar.',
    imageGradient: 'from-orange-600 via-amber-600 to-yellow-600',
  },
  {
    _id: 'pl-4',
    name: 'Amer Fort & Elephant Ridge',
    category: 'Attractions',
    city: 'Jaipur',
    location: { lat: 26.9855, lng: 75.8513 },
    rating: 4.9,
    reviewsCount: 4200,
    price: 500,
    priceLevel: '$$',
    distance: 11.2,
    description: 'Majestic hilltop fortress overlooking Maota Lake with grand courtyard, Sheesh Mahal, and light show.',
    imageGradient: 'from-amber-700 via-orange-600 to-red-600',
  },
  {
    _id: 'pl-5',
    name: 'Kashi Vishwanath Temple',
    category: 'Temples',
    city: 'Varanasi',
    location: { lat: 25.3109, lng: 83.0107 },
    rating: 4.9,
    reviewsCount: 5100,
    price: 0,
    priceLevel: '$',
    distance: 0.8,
    description: 'One of the twelve sacred Jyotirlinga shrines dedicated to Lord Shiva, located on the sacred Ganges banks.',
    imageGradient: 'from-amber-600 via-yellow-600 to-red-700',
  },
  {
    _id: 'pl-6',
    name: 'Hot Air Balloon Safari',
    category: 'Activities',
    city: 'Jaipur',
    location: { lat: 26.9550, lng: 75.8050 },
    rating: 4.7,
    reviewsCount: 340,
    price: 7500,
    priceLevel: '$$$$',
    distance: 8.5,
    description: 'Soar high above royal palaces, ancient forts, and desert villages at tranquil sunrise hours.',
    imageGradient: 'from-purple-600 via-pink-600 to-rose-600',
  },
  {
    _id: 'pl-7',
    name: 'Taj Fort Aguada Resort',
    category: 'Hotels',
    city: 'Goa',
    location: { lat: 15.4989, lng: 73.7731 },
    rating: 4.8,
    reviewsCount: 1250,
    price: 14000,
    priceLevel: '$$$$',
    distance: 15.0,
    description: 'Clifftop coastal resort overlooking the Arabian Sea with Portuguese ramparts and direct beach access.',
    imageGradient: 'from-cyan-700 via-teal-600 to-blue-800',
  },
  {
    _id: 'pl-8',
    name: 'Ganges Sunrise Boat Voyage',
    category: 'Activities',
    city: 'Varanasi',
    location: { lat: 25.3050, lng: 83.0080 },
    rating: 4.9,
    reviewsCount: 2200,
    price: 450,
    priceLevel: '$',
    distance: 1.2,
    description: 'Peaceful dawn wooden boat ride observing ancient morning prayers, bathers, and centuries-old riverside architecture.',
    imageGradient: 'from-indigo-600 via-sky-600 to-teal-600',
  },
];

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlDestination = searchParams.get('destination') || '';
  const urlLat = searchParams.get('lat') ? parseFloat(searchParams.get('lat')) : null;
  const urlLng = searchParams.get('lng') ? parseFloat(searchParams.get('lng')) : null;
  const urlBudget = searchParams.get('budget');

  const { currentLocation, requestLocation, locationLoading } = useUserLocation();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState(urlDestination);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const [distanceMax, setDistanceMax] = useState(50); // in km
  const [minRating, setMinRating] = useState(0); // 0, 3, 4, 4.5
  const [priceTier, setPriceTier] = useState(() => {
    if (urlBudget === 'budget') return '$';
    if (urlBudget === 'moderate') return '$$';
    if (urlBudget === 'luxury') return '$$$$';
    return 'all';
  });
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Data State
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [selectedPlaceForMap, setSelectedPlaceForMap] = useState(null);

  // Synchronize input with URL param changes
  useEffect(() => {
    setSearchQuery(urlDestination);
  }, [urlDestination]);

  // Fetch places
  useEffect(() => {
    let isMounted = true;
    const fetchPlacesData = async () => {
      setLoading(true);
      setApiError(null);
      try {
        let results = [];
        const queryTerm = (urlDestination || searchQuery).trim();
        const isCurrentLocationQuery =
          queryTerm.toLowerCase().includes('current location') ||
          queryTerm.toLowerCase().includes('nearby') ||
          (!queryTerm && (urlLat || currentLocation?.lat));

        const rawLat = urlLat ?? currentLocation?.lat;
        const rawLng = urlLng ?? currentLocation?.lng;
        const hasValidCoords =
          typeof rawLat === 'number' &&
          typeof rawLng === 'number' &&
          Number.isFinite(rawLat) &&
          Number.isFinite(rawLng) &&
          rawLat >= -90 &&
          rawLat <= 90 &&
          rawLng >= -180 &&
          rawLng <= 180;

        if (isCurrentLocationQuery && hasValidCoords) {
          const res = await getNearbyPlaces({
            lat: rawLat,
            lng: rawLng,
            radius: distanceMax * 1000,
            category: selectedCategory !== 'All' ? selectedCategory : undefined,
          });
          const raw = res?.data?.places || res?.places || (Array.isArray(res?.data) ? res.data : []) || (Array.isArray(res) ? res : []);
          results = Array.isArray(raw) ? raw : [];
        } else if (queryTerm && !isCurrentLocationQuery) {
          const res = await searchPlaces({
            q: queryTerm,
            category: selectedCategory !== 'All' ? selectedCategory : undefined,
          });
          const raw = res?.data?.places || res?.places || (Array.isArray(res?.data) ? res.data : []) || (Array.isArray(res) ? res : []);
          results = Array.isArray(raw) ? raw : [];

          // If searchPlaces returned nothing and URL has valid coordinates from a Geoapify card, fallback to nearby around those coordinates
          if (results.length === 0 && Number.isFinite(urlLat) && Number.isFinite(urlLng)) {
            const nearRes = await getNearbyPlaces({
              lat: urlLat,
              lng: urlLng,
              radius: distanceMax * 1000,
              category: selectedCategory !== 'All' ? selectedCategory : undefined,
            });
            const nearRaw = nearRes?.data?.places || nearRes?.places || [];
            results = Array.isArray(nearRaw) ? nearRaw : [];
          }
        } else if (hasValidCoords) {
          const res = await getNearbyPlaces({
            lat: rawLat,
            lng: rawLng,
            radius: distanceMax * 1000,
            category: selectedCategory !== 'All' ? selectedCategory : undefined,
          });
          const raw = res?.data?.places || res?.places || (Array.isArray(res?.data) ? res.data : []) || (Array.isArray(res) ? res : []);
          results = Array.isArray(raw) ? raw : [];
        } else {
          const res = await searchPlaces({
            q: 'India',
            category: selectedCategory !== 'All' ? selectedCategory : undefined,
          });
          const raw = res?.data?.places || res?.places || (Array.isArray(res?.data) ? res.data : []) || (Array.isArray(res) ? res : []);
          results = Array.isArray(raw) ? raw : [];
        }

        // Deduplicate & validate coordinates
        const seen = new Set();
        const deduped = results.filter((p) => {
          const pLat = p.location?.lat ?? p.lat;
          const pLng = p.location?.lng ?? p.lng;
          if (pLat !== undefined && pLng !== undefined && (!Number.isFinite(Number(pLat)) || !Number.isFinite(Number(pLng)))) {
            return false;
          }
          const key = `${String(p.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')}|${String(p.city || '').toLowerCase()}`;
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        if (isMounted) {
          setPlaces(deduped);
        }
      } catch (err) {
        console.error('Error fetching places:', err);
        if (isMounted) {
          setPlaces([]);
          setApiError(err?.response?.data?.message || 'Unable to load destinations right now.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPlacesData();
    return () => {
      isMounted = false;
    };
  }, [urlDestination, urlLat, urlLng, selectedCategory, currentLocation, distanceMax]);

  // Handle Search Input submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('lat');
    newParams.delete('lng');
    if (searchQuery.trim()) {
      newParams.set('destination', searchQuery.trim());
    } else {
      newParams.delete('destination');
    }
    setSearchParams(newParams);
  };

  // Handle GPS location click
  const handleUseLocation = async () => {
    try {
      const loc = await requestLocation();
      if (loc && loc.lat && loc.lng) {
        setSearchQuery('Current Location');
        const newParams = new URLSearchParams(searchParams);
        newParams.set('destination', 'Current Location');
        newParams.set('lat', loc.lat.toFixed(6));
        newParams.set('lng', loc.lng.toFixed(6));
        setSearchParams(newParams);
      }
    } catch (err) {
      console.warn('Geolocation error:', err);
    }
  };

  // Filter places based on Category, Rating, Price, and Distance
  const filteredPlaces = useMemo(() => {
    const list = Array.isArray(places) ? places : [];
    return list.filter((p) => {
      // Category match
      if (selectedCategory !== 'All') {
        const norm = normalizeCategory(p.category);
        if (norm !== selectedCategory) {
          return false;
        }
      }

      // Rating match
      if (minRating > 0 && (p.rating || 0) < minRating) {
        return false;
      }

      // Price Tier match
      if (priceTier !== 'all') {
        const tier = getPlaceTier(p);
        if (tier !== priceTier) return false;
      }

      // Distance match if location available
      if (typeof p.distance === 'number' && p.distance > distanceMax) {
        return false;
      }

      return true;
    });
  }, [places, selectedCategory, minRating, priceTier, distanceMax]);

  // Center coordinates calculation (prioritize explicit destination search/URL coords over GPS)
  const mapCenter = useMemo(() => {
    if (Number.isFinite(urlLat) && Number.isFinite(urlLng)) {
      return { lat: urlLat, lng: urlLng, zoom: 13 };
    }
    if (filteredPlaces.length > 0 && urlDestination && !urlDestination.toLowerCase().includes('current location')) {
      const pLat = filteredPlaces[0].location?.lat ?? filteredPlaces[0].lat;
      const pLng = filteredPlaces[0].location?.lng ?? filteredPlaces[0].lng;
      if (Number.isFinite(pLat) && Number.isFinite(pLng)) {
        return { lat: pLat, lng: pLng, zoom: 12 };
      }
    }
    if (currentLocation?.lat && currentLocation?.lng) {
      return { lat: currentLocation.lat, lng: currentLocation.lng, zoom: 12 };
    }
    if (filteredPlaces.length > 0 && (filteredPlaces[0].location?.lat || filteredPlaces[0].lat)) {
      return {
        lat: filteredPlaces[0].location?.lat ?? filteredPlaces[0].lat,
        lng: filteredPlaces[0].location?.lng ?? filteredPlaces[0].lng,
        zoom: 11,
      };
    }
    // Default: India Center
    return { lat: 20.5937, lng: 78.9629, zoom: 5 };
  }, [urlLat, urlLng, urlDestination, currentLocation, filteredPlaces]);

  // Save place toggle (matches backend savePlaceSchema)
  const toggleSavePlace = async (place, e) => {
    e.preventDefault();
    e.stopPropagation();
    const id = String(place._id || place.id);
    const isCurrentlySaved = savedIds.has(id);
    const updated = new Set(savedIds);

    if (isCurrentlySaved) {
      updated.delete(id);
      setSavedIds(updated);
    } else {
      updated.add(id);
      setSavedIds(updated);
      try {
        const lat = place.location?.lat ?? place.lat;
        const lng = place.location?.lng ?? place.lng;
        await savePlaces({
          provider: place.demoData ? 'demo' : id.startsWith('geo-') ? 'geoapify' : 'osm',
          providerPlaceId: id,
          name: place.name,
          category: normalizeCategory(place.category),
          address: place.address || place.city || '',
          ...(Number.isFinite(lat) && Number.isFinite(lng) ? { coordinates: { lat, lng } } : {}),
          imageUrl: place.imageUrl || '',
        });
      } catch (err) {
        console.error('Failed to save place:', err);
      }
    }
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setMinRating(0);
    setPriceTier('all');
    setDistanceMax(50);
    setSearchQuery('');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Search & Filter Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="flex-1 max-w-2xl relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cities, monuments, heritage, hotels, dining..."
                className="w-full pl-10 pr-24 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-sm font-medium bg-slate-50/70 focus:bg-white transition"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 bg-[#1e3a5f] hover:bg-[#152942] text-white text-xs font-semibold rounded-lg transition"
              >
                Search
              </button>
            </form>

            {/* Right Controls: Location & View Mode Switch */}
            <div className="flex items-center gap-3 justify-between md:justify-end">
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locationLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                title="Detect GPS coordinates"
              >
                <Navigation className={`w-3.5 h-3.5 text-teal-600 ${locationLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">
                  {currentLocation ? 'GPS Located' : 'Use Location'}
                </span>
              </button>

              {/* Mobile Filter Button */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              {/* View Toggle */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition ${
                    viewMode === 'list'
                      ? 'bg-white text-[#1e3a5f] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition ${
                    viewMode === 'map'
                      ? 'bg-white text-[#1e3a5f] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Map</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-150 ${
                  selectedCategory === cat
                    ? 'bg-[#1e3a5f] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block w-64 flex-shrink-0 space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm sticky top-28 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <Sliders className="w-4 h-4 text-[#0ea5e9]" />
                <span>Filters</span>
              </div>
              <button
                onClick={resetFilters}
                className="text-xs text-[#0ea5e9] hover:underline font-semibold"
              >
                Reset
              </button>
            </div>

            {/* Distance Slider */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700">Radius Distance</label>
                <span className="text-xs font-semibold text-[#1e3a5f] bg-sky-50 px-2 py-0.5 rounded">
                  Up to {distanceMax} km
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="100"
                step="2"
                value={distanceMax}
                onChange={(e) => setDistanceMax(Number(e.target.value))}
                className="w-full accent-[#0ea5e9] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>2 km</span>
                <span>50 km</span>
                <span>100 km</span>
              </div>
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Customer Rating</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'All', value: 0 },
                  { label: '★ 3.0+', value: 3.0 },
                  { label: '★ 4.0+', value: 4.0 },
                  { label: '★ 4.5+', value: 4.5 },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMinRating(item.value)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition ${
                      minRating === item.value
                        ? 'bg-amber-50 border-amber-400 text-amber-800 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Tier */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Price Level</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Any Price', val: 'all' },
                  { label: '$ Budget', val: '$' },
                  { label: '$$ Moderate', val: '$$' },
                  { label: '$$$$ Luxury', val: '$$$$' },
                ].map((tier) => (
                  <button
                    key={tier.val}
                    type="button"
                    onClick={() => setPriceTier(tier.val)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition ${
                      priceTier === tier.val
                        ? 'bg-teal-50 border-teal-500 text-teal-800 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary count */}
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 text-center">
              Showing <strong className="text-slate-800">{filteredPlaces.length}</strong> spots
            </div>
          </div>
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex bg-black/50 lg:hidden">
            <div className="w-80 bg-white h-full p-6 space-y-6 overflow-y-auto animate-slide-in">
              <div className="flex items-center justify-between pb-3 border-b">
                <h3 className="font-bold text-slate-800 text-base">Filter Places</h3>
                <button onClick={() => setMobileFilterOpen(false)} className="p-1 text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Distance */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Radius: {distanceMax} km
                </label>
                <input
                  type="range"
                  min="2"
                  max="100"
                  value={distanceMax}
                  onChange={(e) => setDistanceMax(Number(e.target.value))}
                  className="w-full accent-[#0ea5e9]"
                />
              </div>

              {/* Mobile Rating */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Rating</label>
                <div className="grid grid-cols-2 gap-2">
                  {[0, 3, 4, 4.5].map((val) => (
                    <button
                      key={val}
                      onClick={() => setMinRating(val)}
                      className={`p-2 rounded-lg text-xs font-semibold border ${
                        minRating === val ? 'bg-amber-100 border-amber-400' : 'border-slate-200'
                      }`}
                    >
                      {val === 0 ? 'All Ratings' : `★ ${val}+`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Apply / Close */}
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-2.5 rounded-xl bg-[#1e3a5f] text-white font-bold text-sm"
              >
                Apply Filters ({filteredPlaces.length})
              </button>
            </div>
          </div>
        )}

        {/* Places List or Map */}
        <main className="flex-1 min-w-0">
          {viewMode === 'map' ? (
            /* Map View */
            <div className="h-[750px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-lg relative">
              <MapContainer
                center={[mapCenter.lat, mapCenter.lng]}
                zoom={mapCenter.zoom}
                scrollWheelZoom={true}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapUpdater center={mapCenter} zoom={mapCenter.zoom} />

                {/* Render Markers */}
                {filteredPlaces.map((place) => {
                  const lat = place.location?.lat || place.lat;
                  const lng = place.location?.lng || place.lng;
                  if (!lat || !lng) return null;

                  return (
                    <Marker
                      key={place._id || place.id}
                      position={[lat, lng]}
                      icon={createCustomPinIcon(place.category)}
                      eventHandlers={{
                        click: () => setSelectedPlaceForMap(place),
                      }}
                    >
                      <Popup className="custom-popup">
                        <div className="p-1 max-w-[220px]">
                          <span className="text-[10px] font-bold text-[#0ea5e9] uppercase tracking-wider">
                            {normalizeCategory(place.category)}
                          </span>
                          <h4 className="font-bold text-slate-800 text-sm mt-0.5 line-clamp-1">
                            {place.name}
                          </h4>
                          {typeof place.rating === 'number' && place.rating > 0 && (
                            <div className="flex items-center gap-1 text-amber-500 text-xs font-bold my-1">
                              <Star className="w-3 h-3 fill-amber-500" />
                              <span>{place.rating.toFixed(1)}</span>
                              {typeof place.reviewsCount === 'number' && place.reviewsCount > 0 && (
                                <span className="text-slate-400 font-normal ml-1">
                                  ({place.reviewsCount})
                                </span>
                              )}
                            </div>
                          )}
                          <p className="text-xs text-slate-600 line-clamp-2 mb-2">
                            {place.description}
                          </p>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <span className="font-extrabold text-xs text-slate-800">
                              {getEstimatedRateDisplay(place)}
                            </span>
                            <Link
                              to={`/places/${place._id || place.id}`}
                              state={{ placeData: place }}
                              className="text-[11px] font-bold text-[#0ea5e9] hover:underline"
                            >
                              Details &rarr;
                            </Link>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>

              {/* Map floating toggle or counter */}
              <div className="absolute top-4 right-4 z-[400] bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-md border border-slate-200 text-xs font-bold text-slate-700">
                {filteredPlaces.length} locations mapped
              </div>
            </div>
          ) : (
            /* List View */
            <div>
              {loading ? (
                /* Loading Skeletons */
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm animate-pulse space-y-3"
                    >
                      <div className="h-44 bg-slate-200 rounded-xl" />
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-3 bg-slate-200 rounded w-1/2" />
                      <div className="h-3 bg-slate-100 rounded w-full" />
                      <div className="h-3 bg-slate-100 rounded w-5/6" />
                    </div>
                  ))}
                </div>
              ) : apiError ? (
                <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center max-w-lg mx-auto shadow-sm my-12 space-y-3">
                  <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-800">Could Not Load Places</h3>
                  <p className="text-xs sm:text-sm text-slate-500">{apiError}</p>
                  <button
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold text-xs shadow-md transition"
                  >
                    Reset & Retry
                  </button>
                </div>
              ) : filteredPlaces.length === 0 ? (
                /* Empty State */
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-sm my-12">
                  <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                    <Compass className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">No Places Found</h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
                    We could not find any spots matching your current search parameters or filter selections.
                  </p>
                  <button
                    onClick={resetFilters}
                    className="mt-6 px-5 py-2.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold text-xs shadow-md transition"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                /* Grid of PlaceCards */
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredPlaces.map((place) => (
                    <PlaceCard
                      key={place._id || place.id}
                      place={place}
                      isSaved={savedIds.has(place._id || place.id)}
                      onSaveToggle={(e) => toggleSavePlace(place, e)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// Sub-component: PlaceCard
function PlaceCard({ place, isSaved, onSaveToggle }) {
  const placeId = place._id || place.id;
  const normCat = normalizeCategory(place.category);
  const [imgUrl, setImgUrl] = useState(() => place.imageUrl || null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setImgError(false);
    if (place.imageUrl) {
      setImgUrl(place.imageUrl);
    } else {
      setImgUrl(null);
      fetchWikipediaPhoto(place.name).then((wikiImg) => {
        if (isMounted && wikiImg) {
          setImgUrl(wikiImg);
        }
      });
    }
    return () => { isMounted = false; };
  }, [place.name, place.imageUrl]);

  const hasRating = typeof place.rating === 'number' && Number.isFinite(place.rating) && place.rating > 0;
  const hasReviews = typeof place.reviewsCount === 'number' && place.reviewsCount > 0;

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200/80 flex flex-col group transform hover:-translate-y-1">
      {/* Real Place Image Area or Clean Landmark Placeholder (no duplicate random images) */}
      <div className="relative h-48 w-full bg-gradient-to-br from-[#1e3a5f] via-[#0284c7] to-[#0ea5e9] overflow-hidden">
        {imgUrl && !imgError ? (
          <img
            src={imgUrl}
            alt={place.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/85 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mb-2 border border-white/20">
              <Landmark className="w-6 h-6 text-sky-100" />
            </div>
            <span className="text-xs font-semibold text-sky-100">{normCat}</span>
          </div>
        )}

        {/* Gradient shadow overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
          <span className="px-2.5 py-0.5 rounded-full bg-black/40 backdrop-blur-md text-white text-[11px] font-semibold border border-white/20 capitalize">
            {normCat}
          </span>
          <button
            onClick={onSaveToggle}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition ${
              isSaved
                ? 'bg-rose-500 text-white shadow-md'
                : 'bg-black/30 text-white hover:bg-black/50'
            }`}
            title={isSaved ? 'Remove from saved' : 'Save place'}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Verified Rating & City */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between z-10 text-white pointer-events-none">
          {hasRating ? (
            <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md text-xs font-bold border border-white/10">
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>{place.rating.toFixed(1)}</span>
              {hasReviews && (
                <span className="text-white/70 text-[10px] font-normal">
                  ({place.reviewsCount})
                </span>
              )}
            </div>
          ) : (
            <div />
          )}
          {place.city && (
            <span className="text-xs font-semibold text-white/95 drop-shadow-sm flex items-center gap-1">
              <MapPin className="w-3 h-3 text-sky-400" />
              <span>{place.city}</span>
            </span>
          )}
        </div>
      </div>

      {/* Card Info */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-base group-hover:text-[#0ea5e9] transition line-clamp-1">
            {place.name}
          </h3>

          {typeof place.distance === 'number' && Number.isFinite(place.distance) && (
            <p className="mt-1 text-xs text-teal-600 font-medium flex items-center gap-1">
              <Navigation className="w-3 h-3" />
              <span>{formatDistance(place.distance)}</span>
            </p>
          )}

          <p className="mt-2 text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {place.description}
          </p>
        </div>

        {/* Footer with Price (if available) and View Details Button */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {typeof place.price === 'number' ? 'Price' : 'Info'}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800">
              {getEstimatedRateDisplay(place)}
            </span>
          </div>

          <Link
            to={`/places/${placeId}`}
            state={{ placeData: place }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 text-[#0ea5e9] hover:bg-[#0ea5e9] hover:text-white font-bold text-xs transition duration-150"
          >
            <span>View Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
