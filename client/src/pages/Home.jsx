import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  Calendar,
  Users,
  IndianRupee,
  Sparkles,
  Compass,
  ArrowRight,
  Shield,
  Clock,
  Send,
  Navigation,
  Star,
  ChevronRight,
  Route,
  Bot,
  X,
  Loader2,
  Check
} from 'lucide-react';
import { useLocation as useUserLocation } from '../context/LocationContext';
import { getNearbyPlaces } from '../services/api';
import { formatDistance, formatCurrency } from '../utils/formatters';
import { getPlaceImageUrl } from '../services/imageService';

const POPULAR_DESTINATIONS = [
  {
    name: 'Jaipur',
    state: 'Rajasthan',
    gradient: 'from-amber-600 via-rose-600 to-pink-700',
    imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    description: 'The Pink City famous for majestic palaces, historic forts, and colorful bazaars.',
    tag: 'Heritage & Culture',
    rating: 4.8,
  },
  {
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    gradient: 'from-orange-600 via-amber-700 to-yellow-800',
    imageUrl: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
    description: 'Ancient spiritual capital on the sacred Ganges with timeless ghats and evening aarti.',
    tag: 'Spiritual',
    rating: 4.9,
  },
  {
    name: 'Goa',
    state: 'Goa',
    gradient: 'from-teal-500 via-emerald-600 to-cyan-700',
    imageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
    description: 'Sun-drenched golden beaches, Portuguese heritage churches, and vibrant coastal dining.',
    tag: 'Beaches & Leisure',
    rating: 4.7,
  },
  {
    name: 'Kerala',
    state: 'Kerala',
    gradient: 'from-emerald-600 via-green-700 to-teal-800',
    imageUrl: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    description: "God's Own Country, famed for serene backwaters, tea gardens, and authentic Ayurveda.",
    tag: 'Nature & Backwaters',
    rating: 4.9,
  },
  {
    name: 'Rishikesh',
    state: 'Uttarakhand',
    gradient: 'from-cyan-600 via-blue-700 to-indigo-800',
    imageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    description: 'Yoga capital of the world offering Himalayan serenity, meditation, and white-water rafting.',
    tag: 'Adventure & Yoga',
    rating: 4.8,
  },
  {
    name: 'Udaipur',
    state: 'Rajasthan',
    gradient: 'from-purple-600 via-indigo-600 to-blue-700',
    imageUrl: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=800&q=80',
    description: 'City of Lakes renowned for tranquil waters, romantic island palaces, and Rajput splendor.',
    tag: 'Romance & Palaces',
    rating: 4.9,
  },
  {
    name: 'Manali',
    state: 'Himachal Pradesh',
    gradient: 'from-sky-600 via-blue-800 to-slate-900',
    imageUrl: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    description: 'Himalayan wonderland with snow-clad peaks, pine forests, and high-altitude mountain passes.',
    tag: 'Snow & Adventure',
    rating: 4.7,
  },
  {
    name: 'Darjeeling',
    state: 'West Bengal',
    gradient: 'from-teal-600 via-emerald-700 to-sky-900',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
    description: 'Queen of the Hills with emerald tea plantations, toy train rides, and Kanchenjunga vistas.',
    tag: 'Hill Station & Tea',
    rating: 4.8,
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Set Your Dream Destination',
    description: 'Tell us where you want to go, who you are traveling with, and your desired travel dates.',
    icon: Compass,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    step: '02',
    title: 'Personalized AI Curation',
    description: 'Our AI analyzes thousands of spots, local events, and stays matching your exact budget and style.',
    icon: Sparkles,
    color: 'bg-sky-50 text-[#0ea5e9]',
  },
  {
    step: '03',
    title: 'Interactive Day-by-Day Route',
    description: 'Review hour-by-hour plans, adjust activities, track expenses, and view interactive maps.',
    icon: Route,
    color: 'bg-teal-50 text-[#14b8a6]',
  },
  {
    step: '04',
    title: 'Travel Smarter & Real-Time',
    description: 'Access instant AI travel assistance on the go, nearby recommendations, and verified bookings.',
    icon: Bot,
    color: 'bg-indigo-50 text-indigo-600',
  },
];

const POPULAR_SEARCH_DESTINATIONS = [
  { name: 'Jaipur', state: 'Rajasthan', type: 'Heritage & Palaces' },
  { name: 'Goa', state: 'Goa', type: 'Beaches & Stays' },
  { name: 'Manali', state: 'Himachal Pradesh', type: 'Mountains & Snow' },
  { name: 'Varanasi', state: 'Uttar Pradesh', type: 'Spiritual Ghats' },
  { name: 'Udaipur', state: 'Rajasthan', type: 'City of Lakes' },
  { name: 'Rishikesh', state: 'Uttarakhand', type: 'Yoga & Rafting' },
  { name: 'Kerala', state: 'Kerala', type: 'Backwaters & Tea Hills' },
  { name: 'Agra', state: 'Uttar Pradesh', type: 'Taj Mahal & Forts' },
  { name: 'Darjeeling', state: 'West Bengal', type: 'Tea Gardens & Views' },
  { name: 'Ooty', state: 'Tamil Nadu', type: 'Nilgiri Hills' },
  { name: 'Mumbai', state: 'Maharashtra', type: 'Metropolis & Coast' },
  { name: 'Delhi', state: 'Delhi NCR', type: 'Heritage & Cuisine' },
];

export default function Home() {
  const navigate = useNavigate();
  const { currentLocation, requestLocation, locationError, locationLoading } = useUserLocation();

  // Search Bar State
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [guests, setGuests] = useState('2');
  const [budgetTier, setBudgetTier] = useState('moderate');
  const [isDestDropdownOpen, setIsDestDropdownOpen] = useState(false);
  const destDropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (destDropdownRef.current && !destDropdownRef.current.contains(event.target)) {
        setIsDestDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Today's date string for min date constraints
  const todayStr = new Date().toISOString().split('T')[0];

  // Handle Location button click
  const handleLocationClick = async () => {
    try {
      const loc = await requestLocation();
      if (loc && loc.lat) {
        setDestination('Current Location (Nearby)');
        setIsDestDropdownOpen(false);
      }
    } catch (err) {
      console.warn('Geolocation error:', err);
    }
  };

  // Nearby Places State
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState(null);

  // Fetch nearby places if location available
  useEffect(() => {
    if (currentLocation?.lat && currentLocation?.lng) {
      const fetchNearby = async () => {
        setNearbyLoading(true);
        setNearbyError(null);
        try {
          const res = await getNearbyPlaces({
            lat: currentLocation.lat,
            lng: currentLocation.lng,
            radius: 20000,
          });
          const raw = res?.data?.places || res?.places || (Array.isArray(res?.data) ? res.data : []) || (Array.isArray(res) ? res : []);
          const placesList = Array.isArray(raw) ? raw : [];
          if (placesList.length > 0) {
            setNearbyPlaces(placesList.slice(0, 4));
          } else {
            setNearbyPlaces([
              {
                _id: 'sample-nearby-1',
                name: 'City Heritage Walking Trail',
                category: 'Attractions',
                distance: 1.8,
                rating: 4.7,
                price: 300,
                description: 'Explore iconic historic landmarks and hidden architectural gems with local guides.',
              },
              {
                _id: 'sample-nearby-2',
                name: 'The Royal Courtyard Hotel & Bistro',
                category: 'Hotels',
                distance: 3.2,
                rating: 4.8,
                price: 3200,
                description: 'Comfortable boutique stay with artisanal morning breakfast and rooftop pool.',
              },
              {
                _id: 'sample-nearby-3',
                name: 'Spice Valley Traditional Diner',
                category: 'Restaurants',
                distance: 2.1,
                rating: 4.6,
                price: 650,
                description: 'Authentic regional delicacies crafted with stone-ground spices and organic ingredients.',
              },
              {
                _id: 'sample-nearby-4',
                name: 'Serene Sunset Point & Garden',
                category: 'Activities',
                distance: 4.5,
                rating: 4.9,
                price: 0,
                description: 'Breathtaking panoramic viewpoints over the valley surrounded by flowering parks.',
              },
            ]);
          }
        } catch (err) {
          console.error('Failed to load nearby places:', err);
          setNearbyPlaces([
            {
              _id: 'sample-nearby-1',
              name: 'City Heritage Walking Trail',
              category: 'Attractions',
              distance: 1.8,
              rating: 4.7,
              price: 300,
              description: 'Explore iconic historic landmarks and hidden architectural gems with local guides.',
            },
            {
              _id: 'sample-nearby-2',
              name: 'The Royal Courtyard Hotel & Bistro',
              category: 'Hotels',
              distance: 3.2,
              rating: 4.8,
              price: 3200,
              description: 'Comfortable boutique stay with artisanal morning breakfast and rooftop pool.',
            },
            {
              _id: 'sample-nearby-3',
              name: 'Spice Valley Traditional Diner',
              category: 'Restaurants',
              distance: 2.1,
              rating: 4.6,
              price: 650,
              description: 'Authentic regional delicacies crafted with stone-ground spices and organic ingredients.',
            },
            {
              _id: 'sample-nearby-4',
              name: 'Serene Sunset Point & Garden',
              category: 'Activities',
              distance: 4.5,
              rating: 4.9,
              price: 0,
              description: 'Breathtaking panoramic viewpoints over the valley surrounded by flowering parks.',
            },
          ]);
        } finally {
          setNearbyLoading(false);
        }
      };
      fetchNearby();
    }
  }, [currentLocation]);

  // Filtered destination suggestions
  const filteredDestSuggestions = POPULAR_SEARCH_DESTINATIONS.filter((d) => {
    if (!destination.trim() || destination.includes('Current Location')) return true;
    const q = destination.toLowerCase().trim();
    return d.name.toLowerCase().includes(q) || d.state.toLowerCase().includes(q) || d.type.toLowerCase().includes(q);
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const isCurrentLoc =
      destination.includes('Current Location') ||
      destination.includes('Nearby') ||
      (!destination.trim() && currentLocation?.lat);

    if (isCurrentLoc && currentLocation?.lat) {
      params.append('destination', 'Current Location');
      params.append('lat', currentLocation.lat);
      params.append('lng', currentLocation.lng);
    } else if (destination.trim()) {
      params.append('destination', destination.trim());
    } else {
      params.append('destination', 'India');
    }

    if (guests) params.append('guests', guests);
    if (budgetTier) params.append('budget', budgetTier);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1e3a5f] via-[#0284c7] to-[#0ea5e9] text-white pt-20 pb-28 md:pt-28 md:pb-36 shadow-xl">
        {/* Decorative background shapes */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-teal-300 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-sky-100 text-xs sm:text-sm font-medium mb-6 border border-white/20 shadow-sm animate-fade-in">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Next-Generation AI Travel Companion</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-tight drop-shadow-sm">
              Discover More. <br />
              <span className="text-sky-200">Travel Smarter.</span>
            </h1>

            <p className="mt-5 text-lg sm:text-xl text-sky-100 leading-relaxed max-w-2xl mx-auto font-light">
              Experience intelligent itineraries tailored to your unique tastes, budget, and real-time location. From ancient temples to luxury stays, explore India effortlessly.
            </p>
          </div>

          {/* Search & Planning Widget */}
          <div className="mt-10 max-w-5xl mx-auto">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-4 sm:p-6 border border-white/30 text-slate-800">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                {/* Destination Input (5 cols on lg) */}
                <div className="sm:col-span-2 lg:col-span-5 relative" ref={destDropdownRef}>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Where to?
                  </label>
                  <div className="relative flex items-center">
                    {destination.includes('Current Location') ? (
                      <Navigation className="absolute left-3 w-4 h-4 text-teal-600 animate-pulse" />
                    ) : (
                      <MapPin className="absolute left-3 w-4 h-4 text-sky-600" />
                    )}
                    <input
                      type="text"
                      value={destination}
                      onFocus={() => setIsDestDropdownOpen(true)}
                      onChange={(e) => {
                        setDestination(e.target.value);
                        setIsDestDropdownOpen(true);
                      }}
                      placeholder="e.g. Jaipur, Goa, Manali..."
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] focus:border-transparent text-sm font-medium transition bg-white text-slate-800"
                    />
                    {destination && (
                      <button
                        type="button"
                        onClick={() => {
                          setDestination('');
                          setIsDestDropdownOpen(true);
                        }}
                        className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
                        title="Clear destination"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Autocomplete / Suggestions Dropdown */}
                  {isDestDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden divide-y divide-slate-100 animate-fade-in text-slate-800">
                      {/* Quick GPS Option */}
                      <button
                        type="button"
                        onClick={handleLocationClick}
                        disabled={locationLoading}
                        className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-sky-50/70 transition group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 group-hover:bg-teal-100 transition">
                          {locationLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                          ) : (
                            <Navigation className="w-4 h-4 text-teal-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800">Use My Current Location</span>
                            {currentLocation && (
                              <span className="text-[10px] bg-teal-100 text-teal-700 font-semibold px-1.5 py-0.2 rounded-full">
                                GPS Active
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            Find hotels, dining, and attractions nearby
                          </p>
                        </div>
                      </button>

                      {/* Popular Destinations List */}
                      <div className="p-2 max-h-56 overflow-y-auto space-y-0.5">
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Popular Destinations
                        </div>
                        {filteredDestSuggestions.length > 0 ? (
                          filteredDestSuggestions.slice(0, 7).map((dest) => (
                            <button
                              key={dest.name}
                              type="button"
                              onClick={() => {
                                setDestination(dest.name);
                                setIsDestDropdownOpen(false);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between hover:bg-slate-50 transition text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                <span className="font-semibold text-slate-800">{dest.name}</span>
                                <span className="text-slate-400 text-[11px]">• {dest.state}</span>
                              </div>
                              <span className="text-[10px] text-sky-600 bg-sky-50 font-medium px-2 py-0.5 rounded-md shrink-0">
                                {dest.type}
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="p-3 text-center text-xs text-slate-400">
                            Press "Explore Now" to search "{destination}"
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Dates: Depart & Return (3 cols on lg) */}
                <div className="lg:col-span-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Travel Dates
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="relative flex items-center">
                      <Calendar className="absolute left-2.5 w-3.5 h-3.5 text-sky-600 pointer-events-none" />
                      <input
                        type="date"
                        value={startDate}
                        min={todayStr}
                        onChange={(e) => setStartDate(e.target.value)}
                        title="Departure Date"
                        className="w-full pl-7 pr-1.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-xs font-medium transition text-slate-700 bg-white"
                      />
                    </div>
                    <div className="relative flex items-center">
                      <Calendar className="absolute left-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                      <input
                        type="date"
                        value={endDate}
                        min={startDate || todayStr}
                        onChange={(e) => setEndDate(e.target.value)}
                        title="Return Date (Optional)"
                        className="w-full pl-7 pr-1.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-xs font-medium transition text-slate-700 bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Travelers (2 cols on lg) */}
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Travelers
                  </label>
                  <div className="relative flex items-center">
                    <Users className="absolute left-3 w-4 h-4 text-sky-600 pointer-events-none" />
                    <select
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-xs sm:text-sm font-medium transition bg-white text-slate-700 truncate"
                    >
                      <option value="1">1 Solo</option>
                      <option value="2">2 Couple / Duo</option>
                      <option value="3">3 Friends</option>
                      <option value="4">4 Family</option>
                      <option value="5">5+ Group</option>
                    </select>
                  </div>
                </div>

                {/* Search Button (2 cols on lg) */}
                <div className="sm:col-span-2 lg:col-span-2 flex items-end">
                  <button
                    type="submit"
                    className="w-full h-11 bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-200 active:scale-[0.98] cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Explore Now</span>
                  </button>
                </div>
              </form>

              {/* Quick Actions & Location Button Bar */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <span className="font-semibold text-slate-700 mr-1">Quick Filters:</span>
                  <button
                    type="button"
                    onClick={() => setBudgetTier('budget')}
                    className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      budgetTier === 'budget'
                        ? 'bg-sky-50 border-sky-500 text-sky-700 font-bold shadow-xs'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    Budget ($)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBudgetTier('moderate')}
                    className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      budgetTier === 'moderate'
                        ? 'bg-sky-50 border-sky-500 text-sky-700 font-bold shadow-xs'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    Moderate ($$)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBudgetTier('luxury')}
                    className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      budgetTier === 'luxury'
                        ? 'bg-sky-50 border-sky-500 text-sky-700 font-bold shadow-xs'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    Luxury ($$$$)
                  </button>
                </div>

                {/* Location Button */}
                <button
                  type="button"
                  onClick={handleLocationClick}
                  disabled={locationLoading}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition active:scale-95 disabled:opacity-60 cursor-pointer ${
                    destination.includes('Current Location') || currentLocation
                      ? 'bg-teal-50 text-[#14b8a6] border-teal-300 hover:bg-teal-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200'
                  }`}
                  title={currentLocation ? 'Click to search near current location' : 'Use browser GPS'}
                >
                  <Navigation className={`w-3.5 h-3.5 ${locationLoading ? 'animate-spin' : ''}`} />
                  <span>
                    {locationLoading
                      ? 'Locating...'
                      : destination.includes('Current Location')
                      ? 'Location Selected ✓'
                      : currentLocation
                      ? 'Location Active • Click to Select'
                      : 'Use My Location'}
                  </span>
                </button>
              </div>

              {locationError && (
                <p className="mt-2 text-xs text-rose-500 font-medium">{locationError}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter Section */}
      <section className="relative -mt-10 max-w-6xl mx-auto px-4 sm:px-6 z-10">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 sm:p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="pt-2 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-[#1e3a5f]">1,000+</p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">Curated Destinations</p>
          </div>
          <div className="pt-4 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-[#0ea5e9]">500+</p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">Verified Stays & Hotels</p>
          </div>
          <div className="pt-4 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-[#14b8a6]">AI-Powered</p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">Dynamic Itineraries</p>
          </div>
          <div className="pt-4 md:pt-0">
            <p className="text-3xl sm:text-4xl font-extrabold text-amber-500">24 / 7</p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500">Instant AI Guide</p>
          </div>
        </div>
      </section>

      {/* Popular Destinations Grid */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0ea5e9] mb-2">
              <Compass className="w-4 h-4" />
              <span>Incredible India</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1e3a5f] tracking-tight">
              Popular Destinations
            </h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base max-w-xl">
              Hand-picked gems blending royal heritage, sunlit coastlines, spiritual riverfronts, and misty mountain summits.
            </p>
          </div>
          <Link
            to="/explore"
            className="mt-4 md:mt-0 inline-flex items-center gap-2 text-sm font-semibold text-[#0ea5e9] hover:text-[#1e3a5f] transition group"
          >
            <span>View all destinations</span>
            <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {POPULAR_DESTINATIONS.map((dest) => (
            <Link
              key={dest.name}
              to={`/explore?destination=${encodeURIComponent(dest.name)}`}
              className="group relative bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1.5 flex flex-col border border-slate-100"
            >
              {/* Card Header with Real Photography */}
              <div className="relative h-48 w-full bg-slate-900 overflow-hidden">
                <img
                  src={dest.imageUrl || getPlaceImageUrl(dest.name)}
                  alt={dest.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30 pointer-events-none" />

                <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-semibold tracking-wide border border-white/20">
                      {dest.tag}
                    </span>
                    <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-lg text-white text-xs font-bold border border-white/10">
                      <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                      <span>{dest.rating}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-2xl font-bold text-white tracking-tight drop-shadow-sm group-hover:text-amber-200 transition">
                      {dest.name}
                    </h3>
                    <p className="text-xs text-white/85 font-medium">{dest.state}</p>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {dest.description}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0ea5e9] group-hover:text-[#1e3a5f] transition">
                  <span>Explore attractions</span>
                  <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Nearby Places Section */}
      <section className="py-16 bg-gradient-to-b from-white to-slate-100 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-600 mb-2">
                <Navigation className="w-4 h-4" />
                <span>Around You</span>
              </div>
              <h2 className="text-3xl font-bold text-[#1e3a5f] tracking-tight">
                Nearby Attractions & Stays
              </h2>
              <p className="mt-1 text-slate-600 text-sm">
                Discover must-visit highlights, dining, and hotels right in your local vicinity.
              </p>
            </div>
            {currentLocation && (
              <button
                onClick={requestLocation}
                className="mt-3 md:mt-0 text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1"
              >
                <span>Refresh location</span>
              </button>
            )}
          </div>

          {!currentLocation ? (
            /* Prompt to enable location */
            <div className="bg-white rounded-2xl border-2 border-dashed border-sky-200 p-8 sm:p-12 text-center max-w-xl mx-auto shadow-sm">
              <div className="w-16 h-16 mx-auto rounded-full bg-sky-50 text-[#0ea5e9] flex items-center justify-center mb-4">
                <MapPin className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Discover What's Near You</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Allow location permissions to uncover authentic restaurants, scenic lookouts, and boutique stays around your current position.
              </p>
              <button
                type="button"
                onClick={requestLocation}
                disabled={locationLoading}
                className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-semibold text-sm shadow-md transition active:scale-95 disabled:opacity-60"
              >
                <Navigation className={`w-4 h-4 ${locationLoading ? 'animate-spin' : ''}`} />
                <span>{locationLoading ? 'Acquiring GPS...' : 'Enable Location'}</span>
              </button>
            </div>
          ) : nearbyLoading ? (
            /* Skeletons */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm animate-pulse">
                  <div className="w-full h-36 bg-slate-200 rounded-xl mb-4" />
                  <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-slate-200 rounded w-1/2 mb-4" />
                  <div className="h-3 bg-slate-100 rounded w-full mb-2" />
                  <div className="h-3 bg-slate-100 rounded w-4/5" />
                </div>
              ))}
            </div>
          ) : nearbyPlaces.length > 0 ? (
            /* Nearby Cards */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {nearbyPlaces.map((place) => (
                <Link
                  key={place._id || place.id}
                  to={`/places/${place._id || place.id}`}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-200 border border-slate-100 flex flex-col group"
                >
                  <div className="h-44 w-full bg-slate-900 relative overflow-hidden">
                    <img
                      src={place.imageUrl || getPlaceImageUrl(place, place.category)}
                      alt={place.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />

                    <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
                      <span className="self-start px-2 py-0.5 rounded-md bg-black/40 backdrop-blur-md text-white text-[11px] font-semibold border border-white/20">
                        {place.category || 'Spot'}
                      </span>
                      <div className="text-white">
                        <div className="flex items-center gap-1 text-amber-300 text-xs font-bold bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md self-start inline-flex border border-white/10">
                          <Star className="w-3.5 h-3.5 fill-amber-300" />
                          <span>{place.rating || '4.5'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-base group-hover:text-[#0ea5e9] transition line-clamp-1">
                        {place.name}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                        <Navigation className="w-3 h-3 text-teal-600" />
                        <span>{formatDistance(place.distance || 2.5)}</span>
                      </p>
                      <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                        {place.description}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">
                        {place.price ? formatCurrency(place.price) : 'Free / Open'}
                      </span>
                      <span className="text-[#0ea5e9] group-hover:underline">View Details &rarr;</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 bg-white rounded-2xl border border-slate-200">
              <p className="text-slate-500 text-sm">No nearby places found within 20km. Try searching on Explore.</p>
              <Link to="/explore" className="mt-3 inline-block text-xs font-bold text-[#0ea5e9]">
                Open Explore Map &rarr;
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#0ea5e9] mb-2">
            <Route className="w-4 h-4" />
            <span>Effortless Planning</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1e3a5f] tracking-tight">
            How TripNest AI Works
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            From spontaneous weekend road trips to multi-week family adventures, your itinerary builds in seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {HOW_IT_WORKS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.step}
                className="relative bg-white rounded-2xl p-6 shadow-sm hover:shadow-md border border-slate-100 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${step.color} shadow-sm`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-2xl font-black text-slate-200">{step.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Travel Assistant Preview Section */}
      <section className="py-16 bg-[#1e3a5f] text-white overflow-hidden relative">
        <div className="absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-[#0ea5e9]/20 blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left info */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-semibold border border-sky-400/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Intelligent Conversational Agent</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Ask TripNest AI Anything About Your Next Journey
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Whether you need a 3-day vegetarian food tour in Old Delhi, budget homestays near Anjuna Beach, or timing the Ganges Aarti in Varanasi, your personal travel concierge has you covered.
              </p>
              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  to="/ai-guide"
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#14b8a6] hover:from-[#0284c7] hover:to-teal-600 text-white font-bold text-sm shadow-lg hover:shadow-cyan-500/30 transition flex items-center gap-2 active:scale-95"
                >
                  <Bot className="w-5 h-5" />
                  <span>Chat with TripNest AI</span>
                </Link>
                <Link
                  to="/trip-planner"
                  className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition flex items-center gap-2"
                >
                  <span>Build Custom Itinerary</span>
                </Link>
              </div>
            </div>

            {/* Right chat mockup bubble */}
            <div className="lg:col-span-6">
              <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-white/10 shadow-2xl p-5 sm:p-6 space-y-4 max-w-lg mx-auto">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#0ea5e9] to-teal-400 flex items-center justify-center font-bold text-white shadow-md">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">TripNest Travel Concierge</h4>
                      <p className="text-[11px] text-emerald-400 font-medium">Online & Ready</p>
                    </div>
                  </div>
                  <span className="text-[11px] bg-white/10 px-2 py-0.5 rounded text-slate-300">AI Powered</span>
                </div>

                {/* User Message */}
                <div className="flex justify-end">
                  <div className="bg-[#0ea5e9] text-white text-xs sm:text-sm py-2 px-3.5 rounded-2xl rounded-tr-none max-w-[85%] shadow-sm">
                    Can you plan a 3-day trip to Jaipur under ₹15,000 for two with heritage spots and street food?
                  </div>
                </div>

                {/* Assistant Message */}
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-white/10 border border-white/10 text-slate-200 text-xs sm:text-sm py-2.5 px-3.5 rounded-2xl rounded-tl-none max-w-[90%] space-y-1.5">
                    <p className="font-semibold text-sky-300">Absolutely! Here is your custom plan:</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300 text-xs">
                      <li><strong>Day 1:</strong> Amer Fort sunrise, Panna Meena Stepwell & Johari Bazaar street snacks.</li>
                      <li><strong>Day 2:</strong> City Palace, Hawa Mahal, authentic Thali at LMB (~₹1,200).</li>
                      <li><strong>Day 3:</strong> Nahargarh Fort sunset view & local block-print craft workshops.</li>
                    </ul>
                    <p className="text-[11px] text-teal-300 font-medium pt-1">
                      Estimated Cost: ₹12,400 (Leaves ₹2,600 buffer for shopping!)
                    </p>
                  </div>
                </div>

                {/* Input mockup CTA */}
                <Link
                  to="/ai-guide"
                  className="mt-3 block text-center py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-sky-200 hover:text-white transition"
                >
                  Continue this conversation in AI Guide &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner to Try Trip Planner */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#1e3a5f] via-[#0284c7] to-[#14b8a6] p-8 sm:p-12 text-white shadow-2xl text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
              Ready to explore?
            </span>
            <h3 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
              Build Your Complete Dream Itinerary in 60 Seconds
            </h3>
            <p className="mt-2 text-sky-100 text-sm sm:text-base">
              Set budget, pacing, and companion preferences. Let our smart optimizer calculate activity times, travel costs, and meal suggestions.
            </p>
          </div>

          <div className="flex-shrink-0">
            <Link
              to="/trip-planner"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-white text-[#1e3a5f] hover:bg-slate-100 font-extrabold text-sm sm:text-base shadow-xl hover:shadow-2xl transition duration-200 transform hover:-translate-y-0.5 active:scale-95"
            >
              <span>Launch Trip Planner</span>
              <ArrowRight className="w-5 h-5 text-[#0ea5e9]" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
