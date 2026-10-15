import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Users,
  IndianRupee,
  MapPin,
  Compass,
  Trash2,
  Edit3,
  Eye,
  Bookmark,
  ArrowRight,
  Sparkles,
  Lock,
  Plus,
  Clock,
  Heart,
  Star,
  CheckCircle,
  X,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTrips, deleteTrip, getSavedPlaces, deleteSavedPlace } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';

const SAMPLE_TRIPS = [
  {
    _id: 'trip-1',
    title: 'Royal Rajasthan Heritage Expedition',
    destination: 'Jaipur, Rajasthan',
    startDate: '2026-11-12',
    endDate: '2026-11-16',
    travelers: 2,
    budget: 35000,
    estimatedCost: 28500,
    status: 'Upcoming',
    daysCount: 4,
    gradient: 'from-amber-700 via-rose-700 to-red-800',
    itinerary: [
      {
        dayNumber: 1,
        title: 'Arrival & Amer Fort',
        summary: 'Check into Haveli, private guide through Amer Fort and Maota Lake.',
      },
      {
        dayNumber: 2,
        title: 'City Palace & Bazaars',
        summary: 'City Palace Museum, Jantar Mantar, and authentic Rajasthani dining at LMB.',
      },
      {
        dayNumber: 3,
        title: 'Nahargarh Sunset & Block Printing',
        summary: 'Anokhi textile museum and hilltop sunset panorama.',
      },
      {
        dayNumber: 4,
        title: 'Departure & Souvenir Hunting',
        summary: 'Leisurely morning tea and departure.',
      },
    ],
  },
  {
    _id: 'trip-2',
    title: 'Ganges Spiritual Sunrise Tour',
    destination: 'Varanasi, Uttar Pradesh',
    startDate: '2026-12-05',
    endDate: '2026-12-08',
    travelers: 1,
    budget: 15000,
    estimatedCost: 12200,
    status: 'Planned',
    daysCount: 3,
    gradient: 'from-orange-600 via-amber-600 to-yellow-700',
    itinerary: [
      {
        dayNumber: 1,
        title: 'Ghats & Evening Ganga Aarti',
        summary: 'Dashashwamedh Ghat prayer ceremony from wooden rowboat.',
      },
      {
        dayNumber: 2,
        title: 'Kashi Vishwanath & Sarnath',
        summary: 'Early darshan at golden temple followed by deer park in Sarnath.',
      },
      {
        dayNumber: 3,
        title: 'Subah-e-Banaras Dawn Voyage',
        summary: 'Classical sitar morning at Assi Ghat and silk weavers tour.',
      },
    ],
  },
];

const SAMPLE_SAVED_PLACES = [
  {
    _id: 'sp-1',
    name: 'Hawa Mahal (Palace of Winds)',
    category: 'Attractions',
    city: 'Jaipur',
    rating: 4.8,
    price: 200,
  },
  {
    _id: 'sp-2',
    name: 'The Oberoi Rajvilas',
    category: 'Hotels',
    city: 'Jaipur',
    rating: 4.9,
    price: 18500,
  },
  {
    _id: 'sp-3',
    name: 'Assi Ghat Sunrise Boat Station',
    category: 'Activities',
    city: 'Varanasi',
    rating: 4.9,
    price: 450,
  },
];

export default function MyTrips() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState('trips'); // 'trips' or 'saved'
  const [trips, setTrips] = useState(SAMPLE_TRIPS);
  const [savedPlacesList, setSavedPlacesList] = useState(SAMPLE_SAVED_PLACES);
  const [loadingData, setLoadingData] = useState(false);

  // Selected trip for full itinerary modal
  const [inspectTrip, setInspectTrip] = useState(null);

  // Fetch real user trips and saved places if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const loadUserData = async () => {
        setLoadingData(true);
        try {
          const [tripsRes, savedRes] = await Promise.allSettled([
            getTrips(),
            getSavedPlaces(),
          ]);

          if (tripsRes.status === 'fulfilled') {
            const list = tripsRes.value?.data?.trips || tripsRes.value?.trips || (Array.isArray(tripsRes.value?.data) ? tripsRes.value.data : []) || (Array.isArray(tripsRes.value) ? tripsRes.value : []);
            if (Array.isArray(list) && list.length > 0) setTrips(list);
          }

          if (savedRes.status === 'fulfilled') {
            const savedList = savedRes.value?.data?.savedPlaces || savedRes.value?.savedPlaces || (Array.isArray(savedRes.value?.data) ? savedRes.value.data : []) || (Array.isArray(savedRes.value) ? savedRes.value : []);
            if (Array.isArray(savedList) && savedList.length > 0) setSavedPlacesList(savedList);
          }
        } catch (err) {
          console.error('Error loading my trips:', err);
        } finally {
          setLoadingData(false);
        }
      };

      loadUserData();
    }
  }, [isAuthenticated]);

  // Handle Delete Trip
  const handleDeleteTrip = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this trip itinerary?')) return;

    try {
      await deleteTrip(id);
    } catch (err) {
      console.warn('API trip deletion fallback:', err);
    }
    setTrips((prev) => prev.filter((t) => (t._id || t.id) !== id));
    if (inspectTrip && (inspectTrip._id || inspectTrip.id) === id) {
      setInspectTrip(null);
    }
  };

  // Handle Delete Saved Place
  const handleDeleteSaved = async (id, e) => {
    e.stopPropagation();
    try {
      await deleteSavedPlace(id);
    } catch (err) {
      console.warn('API saved place deletion fallback:', err);
    }
    setSavedPlacesList((prev) => prev.filter((p) => (p._id || p.id) !== id));
  };

  // If Auth is loading, show spinner
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#0ea5e9] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Auth requirement guard
  if (!isAuthenticated && !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-sky-50 text-[#0ea5e9] flex items-center justify-center mx-auto shadow-xs">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-[#1e3a5f]">Sign In Required</h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
              Your personalized trips, day-by-day itineraries, and saved bookmarked spots are securely synced with your TripNest account.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              to="/login"
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-bold text-sm shadow-md transition block active:scale-98"
            >
              Sign In to Your Account
            </Link>
            <Link
              to="/register"
              className="w-full py-3 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs transition block"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-[#1e3a5f] via-[#0284c7] to-[#14b8a6] text-white py-12 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2 border border-white/20">
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>Traveler Dashboard</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              My Adventures & Saved Spots
            </h1>
            <p className="mt-1 text-sky-100 text-sm">
              Manage your AI-generated travel itineraries and bookmarked destinations in India.
            </p>
          </div>

          <Link
            to="/trip-planner"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-[#1e3a5f] hover:bg-slate-100 font-extrabold text-xs sm:text-sm shadow-lg transition active:scale-95"
          >
            <Plus className="w-4 h-4 text-[#0ea5e9]" />
            <span>Plan New Trip</span>
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-4 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('trips')}
            className={`pb-2 px-1 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'trips'
                ? 'border-[#0ea5e9] text-[#1e3a5f]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>My Trips ({trips.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`pb-2 px-1 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'saved'
                ? 'border-[#0ea5e9] text-[#1e3a5f]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Saved Places ({savedPlacesList.length})</span>
          </button>
        </div>

        {/* Tab 1: Trips Grid */}
        {activeTab === 'trips' && (
          <div>
            {trips.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-sm my-8 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-sky-50 text-[#0ea5e9] flex items-center justify-center mx-auto">
                  <Compass className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">No Trips Planned Yet</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500">
                    Use our AI planner to create a customized itinerary for your next weekend or holiday in seconds!
                  </p>
                </div>
                <Link
                  to="/trip-planner"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white font-bold text-xs shadow-md"
                >
                  <span>Start Planning</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trips.map((trip) => {
                  const tripId = trip._id || trip.id;
                  const gradient =
                    trip.gradient ||
                    'from-[#1e3a5f] via-[#0284c7] to-[#14b8a6]';

                  return (
                    <div
                      key={tripId}
                      onClick={() => setInspectTrip(trip)}
                      className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col group transform hover:-translate-y-1"
                    >
                      {/* Trip Card Header Banner */}
                      <div
                        className={`h-36 w-full bg-gradient-to-tr ${gradient} p-4 flex flex-col justify-between text-white relative`}
                      >
                        <div className="flex items-center justify-between z-10">
                          <span className="px-2.5 py-0.5 rounded-full bg-black/30 backdrop-blur-md text-[11px] font-bold border border-white/20">
                            {trip.status || 'Upcoming'}
                          </span>
                          <span className="text-xs font-semibold bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-md">
                            {trip.daysCount || 3} Days
                          </span>
                        </div>
                        <div className="z-10">
                          <h3 className="font-bold text-lg drop-shadow-sm group-hover:text-amber-200 transition line-clamp-1">
                            {trip.title || `Trip to ${trip.destination}`}
                          </h3>
                          <p className="text-xs text-sky-100 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" />
                            <span>{trip.destination}</span>
                          </p>
                        </div>
                      </div>

                      {/* Trip Details */}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-2 text-xs text-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                              <Calendar className="w-3.5 h-3.5 text-[#0ea5e9]" />
                              <span>{formatDate(trip.startDate)}</span>
                            </span>
                            <span className="flex items-center gap-1 text-slate-500 font-medium">
                              <Users className="w-3.5 h-3.5 text-[#0ea5e9]" />
                              <span>{trip.travelers} Guests</span>
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-semibold">Budget:</span>
                            <span className="font-bold text-slate-800">
                              {formatCurrency(trip.budget)}
                            </span>
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setInspectTrip(trip)}
                            className="text-xs font-bold text-[#0ea5e9] group-hover:underline flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Itinerary</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('/trip-planner');
                              }}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
                              title="Edit in Planner"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteTrip(tripId, e)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                              title="Delete Trip"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Saved Places Grid */}
        {activeTab === 'saved' && (
          <div>
            {savedPlacesList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-sm my-8 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
                  <Heart className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">No Saved Places Yet</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500">
                    Bookmark your favorite hotels, attractions, and local spots while browsing the explore page.
                  </p>
                </div>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0ea5e9] text-white font-bold text-xs shadow-md"
                >
                  <span>Explore India</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedPlacesList.map((place) => {
                  const placeId = place._id || place.id;
                  return (
                    <div
                      key={placeId}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4 group"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-[#0ea5e9] uppercase tracking-wider bg-sky-50 px-2 py-0.5 rounded">
                            {place.category || 'Spot'}
                          </span>
                          <button
                            onClick={(e) => handleDeleteSaved(placeId, e)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Remove from saved"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h4 className="font-bold text-slate-800 text-base mt-2 group-hover:text-[#0ea5e9] transition">
                          {place.name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">{place.city || 'India'}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-700">
                          {place.price ? formatCurrency(place.price) : 'Free Admission'}
                        </span>
                        <Link
                          to={`/places/${placeId}`}
                          className="text-[#0ea5e9] hover:underline flex items-center gap-1 font-bold"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Inspect Trip Full Itinerary Modal */}
      {inspectTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-6 bg-[#1e3a5f] text-white flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-sky-200 uppercase tracking-wider">
                  Full Itinerary
                </span>
                <h3 className="text-xl font-bold mt-0.5">{inspectTrip.title}</h3>
                <p className="text-xs text-slate-300 mt-1">
                  {formatDate(inspectTrip.startDate)} &mdash; {formatDate(inspectTrip.endDate)} &bull;{' '}
                  {inspectTrip.travelers} Travelers
                </p>
              </div>
              <button
                onClick={() => setInspectTrip(null)}
                className="p-2 rounded-full hover:bg-white/10 text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {inspectTrip.itinerary && Array.isArray(inspectTrip.itinerary) ? (
                inspectTrip.itinerary.map((day, idx) => (
                  <div key={idx} className="border-l-2 border-[#0ea5e9] pl-4 space-y-1 relative">
                    <div className="absolute -left-1.5 top-0 w-3 h-3 rounded-full bg-[#0ea5e9]" />
                    <h4 className="font-bold text-slate-800 text-sm">
                      Day {day.dayNumber}: {day.title || 'Sightseeing'}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {day.summary || day.description || 'Custom day activities planned.'}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Day by day details generated by AI planner.</p>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button
                onClick={() => setInspectTrip(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setInspectTrip(null);
                  navigate('/trip-planner');
                }}
                className="px-5 py-2 rounded-xl bg-[#0ea5e9] text-white text-xs font-bold"
              >
                Open in Planner &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
