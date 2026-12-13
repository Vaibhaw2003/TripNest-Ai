import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Building,
  Wifi,
  Wind,
  Waves,
  Utensils,
  Car,
  Dumbbell,
  Star,
  MapPin,
  ExternalLink,
  Info,
  Check,
  ChevronDown,
  Navigation,
  SlidersHorizontal,
  Coffee,
  Sparkles
} from 'lucide-react';
import { useLocation as useUserLocation } from '../context/LocationContext';
import { searchPlaces } from '../services/api';
import { formatCurrency, formatDistance, truncateText } from '../utils/formatters';
import { getPlaceImageUrl, fetchWikipediaPhoto } from '../services/imageService';

const PROPERTY_TYPES = ['All', 'Hotel', 'Homestay', 'Hostel', 'Guest House', 'Resort'];

const AMENITY_LIST = [
  { id: 'wifi', label: 'WiFi', icon: Wifi },
  { id: 'ac', label: 'AC', icon: Wind },
  { id: 'pool', label: 'Pool', icon: Waves },
  { id: 'restaurant', label: 'Restaurant', icon: Utensils },
  { id: 'parking', label: 'Parking', icon: Car },
  { id: 'gym', label: 'Gym', icon: Dumbbell },
  { id: 'breakfast', label: 'Breakfast', icon: Coffee },
];

const INITIAL_HOTELS = [
  {
    _id: 'ht-1',
    name: 'The Heritage Palace Haveli',
    type: 'Hotel',
    city: 'Jaipur, Rajasthan',
    lat: 26.9124,
    lng: 75.7873,
    rating: 4.8,
    reviewsCount: 420,
    pricePerNight: 4200,
    distance: 2.3,
    amenities: ['wifi', 'ac', 'restaurant', 'parking', 'breakfast'],
    description: 'Restored 19th-century royal haveli featuring traditional frescoed courtyards, marble baths, and rooftop dining.',
    bookingUrl: 'https://www.booking.com',
    imageUrl: 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-amber-700 via-rose-700 to-red-800',
  },
  {
    _id: 'ht-2',
    name: 'Baga Seaside Boutique Stay',
    type: 'Resort',
    city: 'North Goa',
    lat: 15.5553,
    lng: 73.7517,
    rating: 4.7,
    reviewsCount: 310,
    pricePerNight: 5800,
    distance: 0.4,
    amenities: ['wifi', 'ac', 'pool', 'restaurant', 'parking', 'breakfast', 'gym'],
    description: 'Chic beachside haven with direct golden sand access, infinity pool, and sunset cocktail deck.',
    bookingUrl: 'https://www.agoda.com',
    imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-teal-600 via-cyan-600 to-blue-800',
  },
  {
    _id: 'ht-3',
    name: 'Ganga Ghat Heritage Homestay',
    type: 'Homestay',
    city: 'Varanasi, Uttar Pradesh',
    lat: 25.3015,
    lng: 83.0076,
    rating: 4.9,
    reviewsCount: 195,
    pricePerNight: 2400,
    distance: 1.1,
    amenities: ['wifi', 'ac', 'breakfast'],
    description: 'Cozy family-run heritage home steps from Assi Ghat offering rooftop river views and home-cooked organic meals.',
    bookingUrl: 'https://www.airbnb.com',
    imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-orange-600 via-amber-600 to-yellow-700',
  },
  {
    _id: 'ht-4',
    name: 'Zostel Backpacker Hub',
    type: 'Hostel',
    city: 'Rishikesh, Uttarakhand',
    lat: 30.1311,
    lng: 78.3245,
    rating: 4.6,
    reviewsCount: 580,
    pricePerNight: 950,
    distance: 3.5,
    amenities: ['wifi', 'ac', 'restaurant'],
    description: 'Vibrant backpacker hostel with community cafe, evening acoustic jam sessions, and yoga terrace overlooking green hills.',
    bookingUrl: 'https://www.hostelworld.com',
    imageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-indigo-600 via-purple-600 to-pink-700',
  },
  {
    _id: 'ht-5',
    name: 'Lake Pichola Royal Vista',
    type: 'Resort',
    city: 'Udaipur, Rajasthan',
    lat: 24.5753,
    lng: 73.6806,
    rating: 4.9,
    reviewsCount: 680,
    pricePerNight: 9500,
    distance: 4.8,
    amenities: ['wifi', 'ac', 'pool', 'restaurant', 'parking', 'gym', 'breakfast'],
    description: 'Romantic lakeside luxury palace resort with panoramic views of the City Palace and private boat cruises.',
    bookingUrl: 'https://www.booking.com',
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-purple-700 via-blue-700 to-slate-900',
  },
  {
    _id: 'ht-6',
    name: 'Pine Valley Alpine Retreat',
    type: 'Guest House',
    city: 'Manali, Himachal Pradesh',
    lat: 32.2432,
    lng: 77.1892,
    rating: 4.5,
    reviewsCount: 140,
    pricePerNight: 2800,
    distance: 6.2,
    amenities: ['wifi', 'parking', 'restaurant', 'breakfast'],
    description: 'Charming wooden cottage surrounded by apple orchards, cedar pine woods, and panoramic snow peaks.',
    bookingUrl: 'https://www.makemytrip.com',
    imageUrl: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=800&q=80',
    gradient: 'from-emerald-700 via-teal-800 to-slate-900',
  },
];

function calcDistanceKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((v) => typeof v !== 'number' || Number.isNaN(v))) return null;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export default function Hotels() {
  const { currentLocation, requestLocation } = useUserLocation();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [propertyType, setPropertyType] = useState('All');
  const [priceRange, setPriceRange] = useState('all'); // all, under2k, 2k-5k, 5k+
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [sortBy, setSortBy] = useState('rating'); // 'rating', 'price-low', 'price-high', 'distance'
  
  // Data state
  const [hotels, setHotels] = useState(INITIAL_HOTELS);
  const [loading, setLoading] = useState(false);
  const [isDemoData, setIsDemoData] = useState(true);

  // Optional: load dynamic stays from backend API if available
  useEffect(() => {
    const fetchHotels = async () => {
      setLoading(true);
      try {
        const res = await searchPlaces({ category: 'Hotels', q: searchQuery || undefined });
        const raw = res?.data?.places || res?.places || (Array.isArray(res?.data) ? res.data : []) || (Array.isArray(res) ? res : []);
        const list = Array.isArray(raw) ? raw : [];
        if (list.length > 0) {
          // Normalize API data to hotel schema with real image API resolution
          const mapped = list.map((item, idx) => {
            const hLat = item.lat ?? item.location?.lat ?? null;
            const hLng = item.lng ?? item.location?.lng ?? null;
            const computedDist =
              currentLocation?.lat && currentLocation?.lng && typeof hLat === 'number' && typeof hLng === 'number'
                ? calcDistanceKm(currentLocation.lat, currentLocation.lng, hLat, hLng)
                : item.distance ?? null;

            return {
              _id: item._id || item.id || `ht-api-${idx}`,
              name: item.name,
              type: item.type || item.category || 'Hotel',
              city: item.city || item.address || 'India',
              lat: hLat,
              lng: hLng,
              rating: typeof item.rating === 'number' ? item.rating : null,
              reviewsCount: typeof item.reviewsCount === 'number' ? item.reviewsCount : null,
              pricePerNight: typeof item.price === 'number' ? item.price : null,
              distance: computedDist,
              amenities: Array.isArray(item.amenities) ? item.amenities : [],
              description: item.description || 'Accommodation in India.',
              bookingUrl: item.externalUrl || item.bookingUrl || '',
              imageUrl: item.imageUrl || null,
              demoData: Boolean(item.demoData),
              gradient: idx % 2 === 0 ? 'from-blue-700 via-sky-600 to-indigo-800' : 'from-amber-700 via-rose-700 to-red-800',
            };
          });
          setHotels(mapped);
          setIsDemoData(mapped.some((m) => m.demoData));
        } else {
          setHotels(INITIAL_HOTELS);
          setIsDemoData(true);
        }
      } catch (err) {
        setHotels(INITIAL_HOTELS);
        setIsDemoData(true);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchHotels();
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Amenity checkbox toggle
  const toggleAmenity = (amenityId) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenityId) ? prev.filter((a) => a !== amenityId) : [...prev, amenityId]
    );
  };

  // Filter and Sort Pipeline (recomputes real distance whenever GPS updates)
  const filteredHotels = useMemo(() => {
    return hotels
      .map((h) => {
        if (currentLocation?.lat && currentLocation?.lng && typeof h.lat === 'number' && typeof h.lng === 'number') {
          return {
            ...h,
            distance: calcDistanceKm(currentLocation.lat, currentLocation.lng, h.lat, h.lng),
          };
        }
        return h;
      })
      .filter((h) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesName = h.name.toLowerCase().includes(q);
          const matchesCity = h.city.toLowerCase().includes(q);
          if (!matchesName && !matchesCity) return false;
        }

        // Property type
        if (propertyType !== 'All' && h.type?.toLowerCase() !== propertyType.toLowerCase()) {
          return false;
        }

        // Price range
        if (priceRange === 'under2k' && (h.pricePerNight === null || h.pricePerNight >= 2000)) return false;
        if (priceRange === '2k-5k' && (h.pricePerNight === null || h.pricePerNight < 2000 || h.pricePerNight > 5000)) return false;
        if (priceRange === '5k+' && (h.pricePerNight === null || h.pricePerNight <= 5000)) return false;

        // Amenities
        if (selectedAmenities.length > 0) {
          const hasAll = selectedAmenities.every((amenity) =>
            h.amenities?.includes(amenity)
          );
          if (!hasAll) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return (b.rating ?? -1) - (a.rating ?? -1);
        if (sortBy === 'price-low') return (a.pricePerNight ?? Infinity) - (b.pricePerNight ?? Infinity);
        if (sortBy === 'price-high') return (b.pricePerNight ?? -Infinity) - (a.pricePerNight ?? -Infinity);
        if (sortBy === 'distance') return (a.distance ?? Infinity) - (b.distance ?? Infinity);
        return 0;
      });
  }, [hotels, currentLocation, searchQuery, propertyType, priceRange, selectedAmenities, sortBy]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white py-12 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3 border border-white/20">
              <Building className="w-3.5 h-3.5 text-amber-300" />
              <span>Verified Accommodations</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Hotels, Haveli & Stays
            </h1>
            <p className="mt-2 text-sky-100 text-sm max-w-xl">
              Compare handpicked boutique hotels, backpacker hostels, lakeside palaces, and cozy homestays across India.
            </p>
          </div>

          {/* Search Box inside Header */}
          <div className="w-full md:w-96 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search destination, city or hotel..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-800 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-300 shadow-md"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* Notice Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-amber-800 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>
              Prices shown are estimates based on standard season rates. Please check final availability and taxes on partner websites.
            </span>
          </div>
          {isDemoData && (
            <span className="px-2 py-0.5 rounded bg-amber-200/60 font-semibold text-[11px] whitespace-nowrap">
              Demo Preview Data
            </span>
          )}
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            {/* Property Types */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {PROPERTY_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setPropertyType(type)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    propertyType === type
                      ? 'bg-[#1e3a5f] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Price Range & Sort */}
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0ea5e9]"
              >
                <option value="all">All Prices</option>
                <option value="under2k">Budget (&lt; ₹2,000)</option>
                <option value="2k-5k">Mid-range (₹2,000 - ₹5,000)</option>
                <option value="5k+">Luxury (₹5,000+)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0ea5e9]"
              >
                <option value="rating">Sort: Top Rated</option>
                <option value="price-low">Sort: Price (Low to High)</option>
                <option value="price-high">Sort: Price (High to Low)</option>
                <option value="distance">Sort: Distance</option>
              </select>
            </div>
          </div>

          {/* Amenities Filter Row */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Filter by Amenities:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {AMENITY_LIST.map((item) => {
                const Icon = item.icon;
                const isChecked = selectedAmenities.includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleAmenity(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      isChecked
                        ? 'bg-sky-50 border-sky-500 text-sky-800 font-bold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {isChecked && <Check className="w-3 h-3 text-sky-600" />}
                  </button>
                );
              })}

              {selectedAmenities.length > 0 && (
                <button
                  onClick={() => setSelectedAmenities([])}
                  className="text-xs text-rose-500 hover:underline font-semibold ml-2"
                >
                  Clear Amenities
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
          <span>
            Showing <strong className="text-slate-800">{filteredHotels.length}</strong> matching stays
          </span>
          {currentLocation && (
            <span className="text-teal-600 font-semibold flex items-center gap-1">
              <Navigation className="w-3 h-3" />
              Distance calculated from your location
            </span>
          )}
        </div>

        {/* Hotels Responsive Grid (1 col mobile, 2 col tablet, 3 col desktop) */}
        {filteredHotels.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-md mx-auto shadow-sm">
            <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-lg">No Stays Found</h3>
            <p className="mt-1 text-xs text-slate-500">
              No hotels match the current amenity or price filters. Try adjusting your selections.
            </p>
            <button
              onClick={() => {
                setPropertyType('All');
                setPriceRange('all');
                setSelectedAmenities([]);
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 bg-[#0ea5e9] text-white text-xs font-bold rounded-xl"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredHotels.map((hotel) => (
              <HotelCard key={hotel._id} hotel={hotel} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Sub-component: HotelCard
function HotelCard({ hotel }) {
  const [imgUrl, setImgUrl] = useState(() => hotel.imageUrl || getPlaceImageUrl(hotel, 'hotels', hotel.city));
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (!hotel.imageUrl) {
      fetchWikipediaPhoto(hotel.name).then((wikiImg) => {
        if (isMounted && wikiImg) {
          setImgUrl(wikiImg);
        }
      });
    }
    return () => { isMounted = false; };
  }, [hotel.name, hotel.imageUrl]);

  const renderAmenityIcon = (amenityId) => {
    switch (amenityId) {
      case 'wifi':
        return <Wifi key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Free WiFi" />;
      case 'ac':
        return <Wind key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Air Conditioning" />;
      case 'pool':
        return <Waves key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Swimming Pool" />;
      case 'restaurant':
        return <Utensils key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Restaurant on-site" />;
      case 'parking':
        return <Car key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Free Parking" />;
      case 'gym':
        return <Dumbbell key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Fitness Gym" />;
      case 'breakfast':
        return <Coffee key={amenityId} className="w-3.5 h-3.5 text-slate-500" title="Breakfast included" />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200/80 flex flex-col group transform hover:-translate-y-1">
      {/* Real Hotel Image Area */}
      <div className="relative h-52 w-full bg-slate-900 overflow-hidden">
        <img
          src={imgUrl}
          alt={hotel.name}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgUrl(getPlaceImageUrl(hotel.type || 'hotel'))}
          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
            imgLoaded ? 'opacity-100' : 'opacity-85'
          }`}
          loading="lazy"
        />

        {/* Gradient shadow overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/40 pointer-events-none" />

        <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-white text-[11px] font-bold border border-white/20">
              {hotel.type}
            </span>
            {typeof hotel.rating === 'number' && hotel.rating > 0 && (
              <div className="flex items-center gap-1 bg-black/45 backdrop-blur-md px-2 py-0.5 rounded-lg text-white text-xs font-bold border border-white/10">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                <span>{hotel.rating.toFixed(1)}</span>
                {typeof hotel.reviewsCount === 'number' && hotel.reviewsCount > 0 && (
                  <span className="text-white/80 text-[10px] font-normal">
                    ({hotel.reviewsCount})
                  </span>
                )}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-medium text-white/95 flex items-center gap-1 drop-shadow-sm">
              <MapPin className="w-3.5 h-3.5 text-sky-400" />
              <span>{hotel.city}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Hotel Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0ea5e9] transition line-clamp-1">
              {hotel.name}
            </h3>
          </div>

          {hotel.distance && (
            <p className="mt-1 text-xs text-teal-600 font-semibold flex items-center gap-1">
              <Navigation className="w-3 h-3" />
              <span>{formatDistance(hotel.distance)}</span>
            </p>
          )}

          <p className="mt-2 text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {hotel.description}
          </p>

          {/* Amenities Icons */}
          <div className="mt-3 flex items-center gap-2 pt-2 border-t border-slate-100">
            {hotel.amenities?.map((amenity) => renderAmenityIcon(amenity))}
          </div>
        </div>

        {/* Footer: Price & CTA buttons */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {typeof hotel.pricePerNight === 'number' ? 'Estimated Rate' : 'Rate'}
            </span>
            <div className="text-right">
              {typeof hotel.pricePerNight === 'number' ? (
                <>
                  <span className="text-lg font-extrabold text-[#1e3a5f]">
                    {formatCurrency(hotel.pricePerNight)}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium"> / night</span>
                </>
              ) : (
                <span className="text-xs font-semibold text-slate-500">Check partner site</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/places/${hotel._id}`}
              state={{
                placeData: {
                  ...hotel,
                  price: hotel.pricePerNight,
                  category: 'Hotels',
                },
              }}
              className="py-2 px-3 text-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
            >
              View Details
            </Link>
            <a
              href={hotel.bookingUrl || 'https://www.booking.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 text-center rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition active:scale-95"
            >
              <span>Partner Site</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
