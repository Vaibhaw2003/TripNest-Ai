import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation as useRouterLocation, Link } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  ArrowLeft,
  MapPin,
  Star,
  Heart,
  Share2,
  ExternalLink,
  Wifi,
  Wind,
  Waves,
  Utensils,
  Car,
  Clock,
  Sparkles,
  ShieldCheck,
  Check,
  AlertCircle,
  Phone,
  Globe,
  Compass,
  Landmark
} from 'lucide-react';
import { getPlaceById, savePlaces, deleteSavedPlace, getNearbyPlaces } from '../services/api';
import { useLocation as useUserLocation } from '../context/LocationContext';
import { formatCurrency, formatDistance, truncateText } from '../utils/formatters';

// Custom Pin for Place Details Map
const customDetailPin = L.divIcon({
  className: 'custom-detail-marker',
  html: `
    <div style="
      background-color: #1e3a5f;
      color: white;
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 10px rgba(0,0,0,0.35);
      border: 3px solid #ffffff;
    ">
      <div style="transform: rotate(45deg);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="10" r="3"></circle>
        </svg>
      </div>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -32],
});

export default function PlaceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { searchRadiusKm } = useUserLocation();
  const statePlace = routerLocation.state?.placeData || null;

  const [place, setPlace] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [savedRecordId, setSavedRecordId] = useState(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [place?.imageUrl, id]);

  useEffect(() => {
    let isMounted = true;

    const fetchDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        let data = statePlace;
        if (!data) {
          try {
            const res = await getPlaceById(id);
            data = res?.data?.place || res?.place || res?.data || res;
          } catch {
            data = null;
          }
        }

        if (!data) {
          if (isMounted) {
            setError('Place not found or details are no longer available.');
          }
          return;
        }

        if (isMounted) {
          setPlace(data);
        }

        // Fetch live nearby attractions strictly within selected radius around this place
        const pLat = data.lat ?? data.location?.lat;
        const pLng = data.lng ?? data.location?.lng ?? data.lon;
        if (typeof pLat === 'number' && typeof pLng === 'number' && Number.isFinite(pLat) && Number.isFinite(pLng)) {
          try {
            const nearbyRes = await getNearbyPlaces({ lat: pLat, lng: pLng, radius: searchRadiusKm * 1000 });
            const rawNearby = nearbyRes?.data?.places || nearbyRes?.places || [];
            const nearbyList = Array.isArray(rawNearby) ? rawNearby : [];
            if (isMounted) {
              setNearby(
                nearbyList
                  .filter((p) => String(p._id || p.id) !== String(id))
                  .filter((p) => typeof p.distance !== 'number' || p.distance <= searchRadiusKm)
                  .slice(0, 3)
              );
            }
          } catch {
            if (isMounted) setNearby([]);
          }
        } else if (isMounted) {
          setNearby([]);
        }
      } catch (err) {
        console.error('Error in fetchDetails:', err);
        if (isMounted) setError('Unable to load place details at this moment.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDetails();

    return () => {
      isMounted = false;
    };
  }, [id, statePlace, searchRadiusKm]);

  // Handle Save
  const handleSaveToggle = async () => {
    if (!place) return;
    const newState = !isSaved;
    try {
      if (newState) {
        const pId = String(place._id || place.id || id);
        const res = await savePlaces({
          provider: place.demoData ? 'demo' : pId.startsWith('geo-') ? 'geoapify' : 'osm',
          providerPlaceId: pId,
          name: place.name,
          category: place.category || 'attraction',
          address: place.address || place.city || '',
          ...(place.lat && (place.lng ?? place.lon) ? { coordinates: { lat: Number(place.lat), lng: Number(place.lng ?? place.lon) } } : {}),
          imageUrl: place.imageUrl || '',
        });
        const savedId = res?.data?.savedPlace?._id || res?.savedPlace?._id;
        setSavedRecordId(savedId || null);
        setIsSaved(true);
      } else if (savedRecordId) {
        await deleteSavedPlace(savedRecordId);
        setSavedRecordId(null);
        setIsSaved(false);
      } else {
        setIsSaved(false);
      }
    } catch (err) {
      console.error('Failed to update saved place:', err);
      setIsSaved(false);
    }
  };

  // Handle Share link
  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-[#0ea5e9] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading place details...</p>
        </div>
      </div>
    );
  }

  if (error || !place) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center shadow-lg">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800">Place Not Found</h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-500">
            {error || 'The requested destination details could not be retrieved.'}
          </p>
          <button
            onClick={() => navigate('/explore')}
            className="mt-6 px-5 py-2.5 rounded-xl bg-[#1e3a5f] hover:bg-[#152942] text-white font-bold text-xs"
          >
            Back to Explore
          </button>
        </div>
      </div>
    );
  }

  const lat = place.lat ?? place.location?.lat ?? null;
  const lng = place.lng ?? place.location?.lng ?? place.lon ?? null;
  const hasCoords = typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng);
  const showHeroImg = Boolean(place.imageUrl) && !imageFailed;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-[#1e3a5f] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveToggle}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isSaved
                  ? 'bg-rose-50 border-rose-300 text-rose-600'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current text-rose-600' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition relative"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-600" />
              <span>{shareCopied ? 'Link Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Hero Section with Verified Wikimedia/Place Photo or Clean Placeholder */}
        <div className="relative h-72 sm:h-96 w-full rounded-3xl overflow-hidden bg-gradient-to-br from-[#1e3a5f] via-[#0284c7] to-[#0ea5e9] shadow-xl">
          {showHeroImg ? (
            <img
              src={place.imageUrl}
              alt={place.name}
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/80">
              <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/25 mb-2">
                <Landmark className="w-8 h-8 text-sky-100" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-100">
                {place.category || 'Destination'}
              </span>
            </div>
          )}
          {/* Gradient overlay for readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40 pointer-events-none" />

          <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-between pointer-events-none">
            {/* Badges */}
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-bold border border-white/20 tracking-wide uppercase">
                {place.category || 'Spot'}
              </span>

              {/* Verified Rating only if reliable rating exists */}
              {typeof place.rating === 'number' && place.rating > 0 && !place.demoData && (
                <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 border border-white/20">
                  <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                  <span>{place.rating.toFixed(1)}</span>
                  {typeof place.reviewsCount === 'number' && place.reviewsCount > 0 && (
                    <span className="text-white/70 font-normal">
                      ({place.reviewsCount} reviews)
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Place Title & Location */}
            <div className="text-white max-w-2xl space-y-2">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight drop-shadow-md">
                {place.name}
              </h1>
              <p className="text-sm sm:text-base text-sky-100 flex items-center gap-1.5 drop-shadow-xs">
                <MapPin className="w-4 h-4 text-teal-300 flex-shrink-0" />
                <span>{place.address || `${place.city || 'India'}`}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Content Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          {/* Main Info (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            {/* Description */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xl font-bold text-[#1e3a5f]">About this place</h2>
              <p className="text-slate-700 text-sm sm:text-base leading-relaxed">
                {place.description}
              </p>

              {(place.operatingHours || place.bestTimeToVisit) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs sm:text-sm">
                  {place.operatingHours && (
                    <div>
                      <span className="text-slate-400 font-semibold uppercase tracking-wider block text-[11px]">
                        Operating Hours
                      </span>
                      <p className="font-bold text-slate-800 mt-0.5">{place.operatingHours}</p>
                    </div>
                  )}
                  {place.bestTimeToVisit && (
                    <div>
                      <span className="text-slate-400 font-semibold uppercase tracking-wider block text-[11px]">
                        Best Season to Visit
                      </span>
                      <p className="font-bold text-slate-800 mt-0.5">{place.bestTimeToVisit}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Amenities & Highlights (only rendered when place provides amenities) */}
            {Array.isArray(place.amenities) && place.amenities.length > 0 && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
                <h2 className="text-xl font-bold text-[#1e3a5f]">Features & Amenities</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                  {place.amenities.map((amenity, index) => {
                    const Icon = amenity.icon || Check;
                    return (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                      >
                        <div className="w-8 h-8 rounded-lg bg-sky-100 text-[#0ea5e9] flex items-center justify-center flex-shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-slate-700">
                          {typeof amenity === 'string' ? amenity : amenity.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Interactive Leaflet Map for Place Location */}
            {hasCoords && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1e3a5f]">Location & Surroundings</h2>
                  <span className="text-xs text-slate-500 font-mono">
                    {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
                  </span>
                </div>

                <div className="h-64 sm:h-80 w-full rounded-xl overflow-hidden border border-slate-200 relative">
                  <MapContainer
                    center={[lat, lng]}
                    zoom={14}
                    scrollWheelZoom={false}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <Marker position={[lat, lng]} icon={customDetailPin}>
                      <Popup>
                        <div className="font-bold text-xs">{place.name}</div>
                        <div className="text-[11px] text-slate-600">{place.address}</div>
                      </Popup>
                    </Marker>
                  </MapContainer>
                </div>
              </div>
            )}

            {/* Nearby Places Section (within selected search radius) */}
            {nearby.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-[#1e3a5f]">
                  Nearby Attractions (within {searchRadiusKm} km)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {nearby.map((item) => (
                    <Link
                      key={item._id || item.id}
                      to={`/places/${item._id || item.id}`}
                      state={{ placeData: item }}
                      className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs hover:shadow-md transition group block"
                    >
                      <span className="text-[10px] font-bold text-[#0ea5e9] uppercase tracking-wider">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm mt-1 group-hover:text-[#0ea5e9] transition line-clamp-1">
                        {item.name}
                      </h4>
                      <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>
                          {typeof item.distance === 'number'
                            ? `${item.distance} km away`
                            : typeof item.price === 'number'
                            ? item.price === 0
                              ? 'Free'
                              : formatCurrency(item.price)
                            : 'Nearby spot'}
                        </span>
                        {typeof item.rating === 'number' && item.rating > 0 && (
                          <span className="text-amber-500 flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-500" />
                            {item.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Booking & Booking Card (4 cols) */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md sticky top-24 space-y-6">
              <div className="flex items-baseline justify-between pb-4 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {typeof place.price === 'number' ? 'Price / Entry' : 'Pricing Info'}
                </span>
                <span className="text-lg sm:text-xl font-black text-[#1e3a5f]">
                  {typeof place.price === 'number'
                    ? place.price === 0
                      ? 'Free Entry'
                      : formatCurrency(place.price)
                    : 'Not listed'}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                {(place.bookingUrl || place.website || place.externalUrl) ? (
                  <a
                    href={place.bookingUrl || place.website || place.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-[0.98]"
                  >
                    <span>Book / Official Site</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : hasCoords ? (
                  <Link
                    to={`/explore?destination=${encodeURIComponent(place.name)}&lat=${lat}&lng=${lng}&radius=${searchRadiusKm}`}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
                  >
                    <span>Explore Surrounding Map</span>
                    <Compass className="w-4 h-4" />
                  </Link>
                ) : null}

                <button
                  type="button"
                  onClick={handleSaveToggle}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition"
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'text-rose-500 fill-rose-500' : ''}`} />
                  <span>{isSaved ? 'Remove from Saved' : 'Save to Favorites'}</span>
                </button>
              </div>

              <div className="bg-sky-50 rounded-xl p-4 border border-sky-100 space-y-2">
                <div className="flex items-center gap-2 text-sky-800 font-bold text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#0ea5e9]" />
                  <span>TripNest AI Tip</span>
                </div>
                <p className="text-xs text-sky-900 leading-relaxed">
                  Combine this visit with early morning hours to bypass peak queues and capture optimal lighting.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
