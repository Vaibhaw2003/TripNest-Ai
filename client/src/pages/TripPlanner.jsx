import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  IndianRupee,
  Compass,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Printer,
  Share2,
  BookmarkCheck,
  Clock,
  Car,
  Footprints,
  Bus,
  Coffee,
  Sun,
  Sunset,
  Moon,
  CheckCircle,
  AlertCircle,
  Edit2,
  RefreshCw,
  Landmark,
  Utensils,
  Camera,
  ShoppingBag,
  Flame,
  Heart
} from 'lucide-react';
import { generateItinerary, createTrip } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/formatters';

const INTEREST_OPTIONS = [
  'Culture',
  'Nature',
  'Adventure',
  'Food',
  'Shopping',
  'History',
  'Spiritual',
  'Nightlife',
];

const TRAVEL_PACES = [
  { id: 'Relaxed', label: 'Relaxed', desc: '1-2 leisurely spots per day' },
  { id: 'Moderate', label: 'Moderate', desc: 'Balanced sight-seeing & relaxation' },
  { id: 'Packed', label: 'Packed', desc: 'Fast-paced, maximize every hour' },
];

const TRANSPORT_MODES = [
  { id: 'Walking', label: 'Walking', icon: Footprints },
  { id: 'Public Transport', label: 'Public Transport', icon: Bus },
  { id: 'Private Car', label: 'Private Car / Cab', icon: Car },
  { id: 'Mixed', label: 'Mixed', icon: Compass },
];

export default function TripPlanner() {
  const { isAuthenticated } = useAuth();
  const [viewMode, setViewMode] = useState('form'); // 'form' or 'itinerary'
  const [generating, setGenerating] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // 'saving', 'saved', 'error', 'auth_required'
  const [formError, setFormError] = useState(null);
  const [shareFeedback, setShareFeedback] = useState(false);

  // Form inputs
  const [destination, setDestination] = useState('Jaipur');
  const [startDate, setStartDate] = useState('2026-11-10');
  const [endDate, setEndDate] = useState('2026-11-13');
  const [travelers, setTravelers] = useState(2);
  const [budget, setBudget] = useState(25000);
  const [interests, setInterests] = useState(['Culture', 'Food', 'History']);
  const [pace, setPace] = useState('Moderate');
  const [transport, setTransport] = useState('Mixed');

  // Itinerary data state
  const [itinerary, setItinerary] = useState(null);

  // Add activity modal or inline state
  const [activeSlotModal, setActiveSlotModal] = useState(null); // { dayIndex, slot: 'morning'|'afternoon'|'evening' }
  const [newActivityName, setNewActivityName] = useState('');
  const [newActivityCost, setNewActivityCost] = useState(500);
  const [newActivityDuration, setNewActivityDuration] = useState('1.5 hours');
  const [newActivityCategory, setNewActivityCategory] = useState('Activities');

  // Quick preset budgets
  const budgetPresets = [15000, 30000, 60000, 100000];

  const handleInterestToggle = (interest) => {
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  // Generate Itinerary
  const handleGenerateItinerary = async (e) => {
    if (e) e.preventDefault();
    if (!destination.trim()) {
      setFormError('Please enter a destination in India.');
      return;
    }

    const formattedDestination = destination.trim().replace(/\b\w/g, (c) => c.toUpperCase());
    const start = new Date(startDate || Date.now());
    const end = new Date(endDate || Date.now() + 3 * 86400000);
    if (startDate && endDate && end < start) {
      setFormError('End date cannot be earlier than start date.');
      return;
    }
    setFormError(null);

    setGenerating(true);
    try {
      const diffTime = Math.abs(end - start);
      const durationDays = Math.max(1, Math.min(14, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 3));
      const targetBudget = Number(budget) || 15000;
      const numTravelers = Number(travelers) || 1;

      const preferences = {
        destination: formattedDestination,
        startDate,
        endDate,
        durationDays,
        travelers: numTravelers,
        budget: targetBudget,
        interests,
        pace: pace.toLowerCase(),
        transport,
      };

      let resultItinerary = null;

      try {
        const response = await generateItinerary(preferences);
        const rawData = response?.data?.itinerary || response?.itinerary || response?.data || response;
        const daysList = rawData?.days || rawData?.itinerary;

        if (Array.isArray(daysList) && daysList.length > 0) {
          resultItinerary = {
            title: rawData.title || `${durationDays}-Day Ultimate ${formattedDestination} Journey`,
            destination: formattedDestination,
            startDate,
            endDate,
            travelers: numTravelers,
            totalBudget: targetBudget,
            pace,
            transport,
            provider: rawData.provider || 'gemini',
            model: rawData.model || '',
            demoMode: Boolean(rawData.demoMode),
            localTips: Array.isArray(rawData.localTips) ? rawData.localTips : [],
            packingSuggestions: Array.isArray(rawData.packingSuggestions) ? rawData.packingSuggestions : [],
            budgetBreakdown: rawData.budgetBreakdown,
            days: daysList.map((d, idx) => ({
              dayNumber: d.dayNumber || d.day || idx + 1,
              day: d.day || d.dayNumber || idx + 1,
              date: d.date || new Date(start.getTime() + idx * 86400000).toISOString().split('T')[0],
              morning: (d.morning || []).map((a, aIdx) => ({
                id: a.id || `act-${idx + 1}-m${aIdx + 1}`,
                name: a.name,
                description: a.description || '',
                duration: a.duration || '2 hours',
                cost: a.cost ?? a.estimatedCost ?? 0,
                estimatedCost: a.estimatedCost ?? a.cost ?? 0,
                category: a.category || a.type || 'Activities',
                type: a.type || a.category || 'Activities',
              })),
              afternoon: (d.afternoon || []).map((a, aIdx) => ({
                id: a.id || `act-${idx + 1}-a${aIdx + 1}`,
                name: a.name,
                description: a.description || '',
                duration: a.duration || '2 hours',
                cost: a.cost ?? a.estimatedCost ?? 0,
                estimatedCost: a.estimatedCost ?? a.cost ?? 0,
                category: a.category || a.type || 'Food',
                type: a.type || a.category || 'Food',
              })),
              evening: (d.evening || []).map((a, aIdx) => ({
                id: a.id || `act-${idx + 1}-e${aIdx + 1}`,
                name: a.name,
                description: a.description || '',
                duration: a.duration || '2.5 hours',
                cost: a.cost ?? a.estimatedCost ?? 0,
                estimatedCost: a.estimatedCost ?? a.cost ?? 0,
                category: a.category || a.type || 'Culture',
                type: a.type || a.category || 'Culture',
              })),
            })),
          };
        }
      } catch (apiErr) {
        console.warn('Backend itinerary generator offline or returned error. Using intelligent fallback generator:', apiErr);
      }

      // If API didn't return standard day-by-day structure, generate intelligent budget-balanced plan
      if (!resultItinerary || !Array.isArray(resultItinerary.days)) {
        // Balanced proportions: Accommodation 38%, Food 24%, Transit 16%, Activities 14%, Other 8%
        const dailyActivitiesBudget = Math.round((targetBudget * 0.14) / durationDays);
        const dailyFoodBudget = Math.round((targetBudget * 0.24) / durationDays);

        const morningCost = Math.round(dailyActivitiesBudget * 0.45);
        const afternoonCost = dailyFoodBudget;
        const eveningCost = dailyActivitiesBudget - morningCost;

        const sampleDays = [];
        for (let i = 1; i <= durationDays; i++) {
          const currentDayDate = new Date(start.getTime() + (i - 1) * 86400000);
          sampleDays.push({
            dayNumber: i,
            day: i,
            date: currentDayDate.toISOString().split('T')[0],
            morning: [
              {
                id: `act-${i}-m1`,
                name: i === 1 ? `Arrival & Check-in at ${formattedDestination} Stay` : `Historic Landmark Sightseeing`,
                description: `Settle in, savor morning masala chai, and explore foundational highlights of ${formattedDestination}.`,
                duration: '2.5 hrs',
                cost: morningCost,
                estimatedCost: morningCost,
                category: 'Activities',
                type: 'Activities',
              },
            ],
            afternoon: [
              {
                id: `act-${i}-a1`,
                name: `Artisan Heritage Walk & Regional Lunch`,
                description: `Taste authentic regional specialties and stroll through traditional craft bazaars in ${formattedDestination}.`,
                duration: '2 hrs',
                cost: afternoonCost,
                estimatedCost: afternoonCost,
                category: 'Food',
                type: 'Food',
              },
            ],
            evening: [
              {
                id: `act-${i}-e1`,
                name: `Sunset Lookout & Cultural Performance`,
                description: `Panoramic vistas accompanied by folk melodies and evening cultural ceremonies.`,
                duration: '2.5 hrs',
                cost: eveningCost,
                estimatedCost: eveningCost,
                category: 'Culture',
                type: 'Culture',
              },
            ],
          });
        }

        resultItinerary = {
          title: `${durationDays}-Day Ultimate ${formattedDestination} Journey`,
          destination: formattedDestination,
          startDate,
          endDate,
          travelers: numTravelers,
          totalBudget: targetBudget,
          pace,
          transport,
          days: sampleDays,
        };
      }

      setItinerary(resultItinerary);
      setViewMode('itinerary');
    } catch (err) {
      console.error('Failed to generate itinerary:', err);
    } finally {
      setGenerating(false);
    }
  };

  // Reordering activities inside a time slot
  const moveActivity = (dayIndex, slot, activityIndex, direction) => {
    if (!itinerary || !itinerary.days) return;
    const newDays = [...itinerary.days];
    const targetSlot = [...newDays[dayIndex][slot]];
    const newIndex = activityIndex + direction;

    if (newIndex < 0 || newIndex >= targetSlot.length) return;

    const temp = targetSlot[activityIndex];
    targetSlot[activityIndex] = targetSlot[newIndex];
    targetSlot[newIndex] = temp;

    newDays[dayIndex][slot] = targetSlot;
    setItinerary({ ...itinerary, days: newDays });
  };

  // Delete activity
  const removeActivity = (dayIndex, slot, activityIndex) => {
    if (!itinerary || !itinerary.days) return;
    const newDays = [...itinerary.days];
    newDays[dayIndex][slot] = newDays[dayIndex][slot].filter((_, idx) => idx !== activityIndex);
    setItinerary({ ...itinerary, days: newDays });
  };

  // Add new activity
  const handleAddActivitySubmit = (e) => {
    e.preventDefault();
    if (!activeSlotModal || !newActivityName.trim()) return;

    const { dayIndex, slot } = activeSlotModal;
    const newDays = [...itinerary.days];
    const newAct = {
      id: `custom-act-${Date.now()}`,
      name: newActivityName.trim(),
      description: 'Custom activity added by traveler.',
      duration: newActivityDuration || '1.5 hours',
      cost: Number(newActivityCost) || 0,
      estimatedCost: Number(newActivityCost) || 0,
      category: newActivityCategory || 'Activities',
      type: newActivityCategory || 'Activities',
    };

    newDays[dayIndex][slot] = [...newDays[dayIndex][slot], newAct];
    setItinerary({ ...itinerary, days: newDays });
    setActiveSlotModal(null);
    setNewActivityName('');
  };

  // Budget calculations: dynamically updates based on actual items and proportional allocations
  const budgetCalculations = useMemo(() => {
    if (!itinerary || !itinerary.days) {
      return { totalCost: 0, breakdown: {}, isOverBudget: false, percentUsed: 0 };
    }

    const totalBudget = Number(itinerary.totalBudget || budget) || 15000;

    // Baseline allocations proportional to total budget
    const baseAccommodation = Math.round(totalBudget * 0.38);
    const baseTransport = Math.round(totalBudget * 0.16);
    const baseOther = Math.round(totalBudget * 0.08);

    // Dynamic actual sums from itinerary activities
    let activitiesCost = 0;
    let foodCost = 0;

    itinerary.days.forEach((day) => {
      ['morning', 'afternoon', 'evening'].forEach((slot) => {
        (day[slot] || []).forEach((act) => {
          const cost = Number(act.cost ?? act.estimatedCost ?? 0);
          if (act.category === 'Food' || act.type === 'food') {
            foodCost += cost;
          } else {
            activitiesCost += cost;
          }
        });
      });
    });

    const totalEstimated = baseAccommodation + baseTransport + baseOther + activitiesCost + foodCost;
    const isOver = totalEstimated > totalBudget;
    const percent = Math.min(100, Math.round((totalEstimated / totalBudget) * 100));

    return {
      totalCost: totalEstimated,
      isOverBudget: isOver,
      percentUsed: percent,
      breakdown: {
        Accommodation: baseAccommodation,
        Food: foodCost,
        Activities: activitiesCost,
        Transport: baseTransport,
        Other: baseOther,
      },
    };
  }, [itinerary, budget]);

  // Save Trip to API
  const handleSaveTrip = async () => {
    if (!itinerary || !itinerary.days) return;
    if (!isAuthenticated) {
      setSaveStatus('auth_required');
      return;
    }
    setSaveStatus('saving');
    try {
      const formattedDestination = (destination || itinerary.destination || 'India')
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const payload = {
        title: itinerary.title || `Trip to ${formattedDestination}`,
        destination: formattedDestination,
        startDate: itinerary.startDate || startDate,
        endDate: itinerary.endDate || endDate,
        travelers: Number(travelers) || 1,
        budget: Number(budget) || 15000,
        currency: 'INR',
        interests,
        itinerary: itinerary.days.map((d, idx) => ({
          day: d.day || d.dayNumber || idx + 1,
          dayNumber: d.dayNumber || d.day || idx + 1,
          date: d.date || '',
          morning: (d.morning || []).map((a) => ({
            name: a.name,
            description: a.description || '',
            duration: a.duration || '2 hours',
            estimatedCost: a.cost ?? a.estimatedCost ?? 0,
            cost: a.cost ?? a.estimatedCost ?? 0,
            type: a.category || a.type || 'sightseeing',
            category: a.category || a.type || 'sightseeing',
          })),
          afternoon: (d.afternoon || []).map((a) => ({
            name: a.name,
            description: a.description || '',
            duration: a.duration || '2 hours',
            estimatedCost: a.cost ?? a.estimatedCost ?? 0,
            cost: a.cost ?? a.estimatedCost ?? 0,
            type: a.category || a.type || 'food',
            category: a.category || a.type || 'food',
          })),
          evening: (d.evening || []).map((a) => ({
            name: a.name,
            description: a.description || '',
            duration: a.duration || '2.5 hours',
            estimatedCost: a.cost ?? a.estimatedCost ?? 0,
            cost: a.cost ?? a.estimatedCost ?? 0,
            type: a.category || a.type || 'culture',
            category: a.category || a.type || 'culture',
          })),
        })),
        budgetBreakdown: {
          accommodation: budgetCalculations.breakdown.Accommodation || 0,
          food: budgetCalculations.breakdown.Food || 0,
          transportation: budgetCalculations.breakdown.Transport || 0,
          activities: budgetCalculations.breakdown.Activities || 0,
          other: budgetCalculations.breakdown.Other || 0,
        },
        status: 'planned',
      };

      await createTrip(payload);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to save trip:', err);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(null), 4000);
    }
  };

  // Print/Share
  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setShareFeedback(true);
      setTimeout(() => setShareFeedback(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20">
      {/* Top Header */}
      <div className="bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] text-white py-10 px-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2 border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI Itinerary Generator</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Interactive Trip Planner
            </h1>
            <p className="mt-1 text-sky-100 text-sm">
              Build, customize, and budget your vacation across India with minute-by-minute AI intelligence.
            </p>
          </div>

          {/* Mode Switcher */}
          {itinerary && (
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-md p-1.5 rounded-2xl border border-white/30">
              <button
                type="button"
                onClick={() => setViewMode('form')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                  viewMode === 'form' ? 'bg-white text-[#1e3a5f] shadow' : 'text-white hover:bg-white/10'
                }`}
              >
                Edit Preferences
              </button>
              <button
                type="button"
                onClick={() => setViewMode('itinerary')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                  viewMode === 'itinerary' ? 'bg-white text-[#1e3a5f] shadow' : 'text-white hover:bg-white/10'
                }`}
              >
                View Itinerary
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {viewMode === 'form' ? (
          /* Form View */
          <div className="max-w-3xl mx-auto bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl space-y-8">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-[#1e3a5f]">Design Your Perfect Vacation</h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Provide your travel details below and let TripNest AI formulate a realistic, budget-conscious plan.
              </p>
            </div>

            <form onSubmit={handleGenerateItinerary} className="space-y-6">
              {/* Destination */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Destination in India
                </label>
                <div className="relative">
                  <Compass className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0ea5e9]" />
                  <input
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Varanasi, Udaipur, Goa, Kerala, Manali..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] text-sm font-semibold"
                  />
                </div>
              </div>

              {/* Dates & Travelers Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Start Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0ea5e9]" />
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    End Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0ea5e9]" />
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Travelers
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0ea5e9]" />
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={travelers}
                      onChange={(e) => setTravelers(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Budget INR */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Total Estimated Budget (INR)
                  </label>
                  <span className="text-xs font-extrabold text-[#0ea5e9]">
                    {formatCurrency(budget)}
                  </span>
                </div>
                <div className="relative">
                  <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0ea5e9]" />
                  <input
                    type="number"
                    min="5000"
                    step="1000"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]"
                  />
                </div>

                {/* Quick budget chips */}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[11px] text-slate-400 font-medium">Quick presets:</span>
                  {budgetPresets.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setBudget(amt)}
                      className="px-2.5 py-0.5 rounded-lg border border-slate-200 hover:border-sky-300 bg-slate-50 text-[11px] font-semibold text-slate-600 transition"
                    >
                      {formatCurrency(amt)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interests (Checkboxes) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Travel Interests & Passions
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {INTEREST_OPTIONS.map((interest) => {
                    const selected = interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => handleInterestToggle(interest)}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition ${
                          selected
                            ? 'bg-sky-50 border-sky-500 text-sky-800 shadow-xs'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>{interest}</span>
                        {selected && <CheckCircle className="w-3.5 h-3.5 text-sky-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Travel Pace */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Preferred Travel Pace
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {TRAVEL_PACES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPace(item.id)}
                      className={`p-3 rounded-xl border text-left transition ${
                        pace === item.id
                          ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <p className="font-bold text-xs">{item.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Transport Preference */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Local Transport Mode
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {TRANSPORT_MODES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTransport(item.id)}
                        className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold transition ${
                          transport === item.id
                            ? 'bg-[#1e3a5f] border-[#1e3a5f] text-white shadow-xs'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={generating}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#1e3a5f] via-[#0284c7] to-[#0ea5e9] hover:from-[#152942] hover:to-[#0284c7] text-white font-extrabold text-base shadow-xl transition duration-200 active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Analyzing Destination & Synthesizing Itinerary...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <span>Generate AI Itinerary</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Itinerary View */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Days Column (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              {/* Itinerary Header Bar */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-800">
                      {itinerary?.title || `Journey to ${destination}`}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        itinerary?.provider === 'gemini' && !itinerary?.demoMode
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>
                        {itinerary?.provider === 'gemini' && !itinerary?.demoMode
                          ? `Gemini AI${itinerary?.model ? ` • ${itinerary.model}` : ''}`
                          : 'Demo Fallback'}
                      </span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                    <span>
                      {formatDate(startDate)} &mdash; {formatDate(endDate)}
                    </span>
                    <span>&bull;</span>
                    <span>{travelers} Travelers</span>
                    <span>&bull;</span>
                    <span>{pace} Pace</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrint}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition"
                    title="Print Itinerary"
                  >
                    <Printer className="w-4 h-4" />
                    <span className="hidden sm:inline">Print</span>
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition"
                    title="Share Link"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {shareFeedback ? 'Copied!' : 'Share'}
                    </span>
                  </button>
                  <button
                    onClick={() => handleGenerateItinerary()}
                    disabled={generating}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition"
                    title="Regenerate"
                  >
                    <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Regenerate</span>
                  </button>
                </div>
              </div>

              {/* Day Cards */}
              {itinerary?.days?.map((day, dayIndex) => (
                <div
                  key={day.dayNumber}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  {/* Day Header Banner */}
                  <div className="bg-gradient-to-r from-slate-900 via-[#1e3a5f] to-slate-800 text-white px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-300 font-extrabold flex items-center justify-center text-sm border border-sky-400/30">
                        {day.dayNumber}
                      </div>
                      <div>
                        <h3 className="font-bold text-base">Day {day.dayNumber}</h3>
                        <p className="text-xs text-slate-300">{formatDate(day.date)}</p>
                      </div>
                    </div>

                    <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-slate-200 font-medium">
                      {(day.morning?.length || 0) +
                        (day.afternoon?.length || 0) +
                        (day.evening?.length || 0)}{' '}
                      Activities
                    </span>
                  </div>

                  {/* Slots: Morning, Afternoon, Evening */}
                  <div className="p-6 space-y-6">
                    {/* Morning */}
                    <SlotSection
                      title="Morning"
                      icon={Sun}
                      iconColor="text-amber-500"
                      activities={day.morning || []}
                      onMove={(actIdx, dir) => moveActivity(dayIndex, 'morning', actIdx, dir)}
                      onRemove={(actIdx) => removeActivity(dayIndex, 'morning', actIdx)}
                      onAdd={() => setActiveSlotModal({ dayIndex, slot: 'morning' })}
                    />

                    {/* Afternoon */}
                    <SlotSection
                      title="Afternoon"
                      icon={Coffee}
                      iconColor="text-orange-500"
                      activities={day.afternoon || []}
                      onMove={(actIdx, dir) => moveActivity(dayIndex, 'afternoon', actIdx, dir)}
                      onRemove={(actIdx) => removeActivity(dayIndex, 'afternoon', actIdx)}
                      onAdd={() => setActiveSlotModal({ dayIndex, slot: 'afternoon' })}
                    />

                    {/* Evening */}
                    <SlotSection
                      title="Evening"
                      icon={Moon}
                      iconColor="text-indigo-500"
                      activities={day.evening || []}
                      onMove={(actIdx, dir) => moveActivity(dayIndex, 'evening', actIdx, dir)}
                      onRemove={(actIdx) => removeActivity(dayIndex, 'evening', actIdx)}
                      onAdd={() => setActiveSlotModal({ dayIndex, slot: 'evening' })}
                    />
                  </div>
                </div>
              ))}

              {/* AI Local Tips & Packing Suggestions */}
              {((itinerary?.localTips?.length > 0) || (itinerary?.packingSuggestions?.length > 0)) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {itinerary?.localTips?.length > 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                      <h3 className="text-sm font-bold text-[#1e3a5f] flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#0ea5e9]" />
                        <span>Local Travel Tips</span>
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                        {itinerary.localTips.map((tip, idx) => (
                          <li key={idx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {itinerary?.packingSuggestions?.length > 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                      <h3 className="text-sm font-bold text-[#1e3a5f] flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        <span>Packing Suggestions</span>
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                        {itinerary.packingSuggestions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Budget Summary & Actions Sidebar (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md sticky top-24 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-[#1e3a5f]">Budget Breakdown</h3>
                  <p className="text-xs text-slate-500">Real-time expenditure projections</p>
                </div>

                {/* Over/Under Indicator */}
                <div
                  className={`p-4 rounded-xl border flex items-center justify-between ${
                    budgetCalculations.isOverBudget
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {budgetCalculations.isOverBudget ? (
                      <AlertCircle className="w-5 h-5 text-rose-600" />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                    )}
                    <div>
                      <p className="text-xs font-bold">
                        {budgetCalculations.isOverBudget
                          ? 'Over Allocated Budget'
                          : 'Within Target Budget'}
                      </p>
                      <p className="text-[11px] opacity-80">
                        {budgetCalculations.percentUsed}% of budget utilized
                      </p>
                    </div>
                  </div>
                </div>

                {/* Big numbers */}
                <div className="space-y-1 pb-4 border-b border-slate-100">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Target Budget:</span>
                    <span className="font-semibold">{formatCurrency(budget)}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm font-bold text-slate-700">Estimated Total:</span>
                    <span
                      className={`text-xl font-extrabold ${
                        budgetCalculations.isOverBudget ? 'text-rose-600' : 'text-[#1e3a5f]'
                      }`}
                    >
                      {formatCurrency(budgetCalculations.totalCost)}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        budgetCalculations.isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, budgetCalculations.percentUsed)}%` }}
                    />
                  </div>
                </div>

                {/* Category bars */}
                <div className="space-y-3 pt-2">
                  {Object.entries(budgetCalculations.breakdown).map(([cat, amt]) => {
                    const catPercent = Math.round(
                      (amt / (budgetCalculations.totalCost || 1)) * 100
                    );
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600 font-medium">{cat}</span>
                          <span className="font-bold text-slate-800">{formatCurrency(amt)}</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-[#0ea5e9] h-full rounded-full"
                            style={{ width: `${catPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Save Trip Button */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <button
                    onClick={handleSaveTrip}
                    disabled={saveStatus === 'saving'}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#1e3a5f] hover:bg-[#152942] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 active:scale-98 disabled:opacity-60"
                  >
                    {saveStatus === 'saving' ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : saveStatus === 'saved' ? (
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <BookmarkCheck className="w-4 h-4" />
                    )}
                    <span>
                      {saveStatus === 'saving'
                        ? 'Saving...'
                        : saveStatus === 'saved'
                        ? 'Trip Saved to My Trips!'
                        : 'Save Complete Trip'}
                    </span>
                  </button>

                  {saveStatus === 'saved' && (
                    <Link
                      to="/my-trips"
                      className="block text-center text-xs font-bold text-[#0ea5e9] hover:underline py-1"
                    >
                      View this trip in My Trips &rarr;
                    </Link>
                  )}

                  {saveStatus === 'auth_required' && (
                    <div className="text-center text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      Please{' '}
                      <Link to="/login" className="text-[#0ea5e9] underline font-bold">
                        sign in
                      </Link>{' '}
                      to save this trip to your account.
                    </div>
                  )}

                  {saveStatus === 'error' && (
                    <p className="text-center text-xs font-semibold text-rose-600 py-1">
                      Unable to save trip. Please ensure you are logged in and try again.
                    </p>
                  )}

                  <button
                    onClick={() => setViewMode('form')}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition"
                  >
                    Adjust Dates & Budget
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Add Activity Modal */}
      {activeSlotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-slate-800 text-lg">
              Add Activity to {activeSlotModal.slot.toUpperCase()}
            </h3>
            <form onSubmit={handleAddActivitySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Activity Name
                </label>
                <input
                  type="text"
                  required
                  value={newActivityName}
                  onChange={(e) => setNewActivityName(e.target.value)}
                  placeholder="e.g. Visit Stepwell / Sunset Boat Ride"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0ea5e9]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Estimated Cost (INR)
                  </label>
                  <input
                    type="number"
                    value={newActivityCost}
                    onChange={(e) => setNewActivityCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={newActivityDuration}
                    onChange={(e) => setNewActivityDuration(e.target.value)}
                    placeholder="e.g. 2 hours"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={newActivityCategory}
                  onChange={(e) => setNewActivityCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="Activities">Activities</option>
                  <option value="Food">Food / Dining</option>
                  <option value="Culture">Culture / Heritage</option>
                  <option value="Shopping">Shopping</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSlotModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0ea5e9] text-white text-xs font-bold"
                >
                  Add Activity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-component: Slot Section (Morning, Afternoon, Evening)
function SlotSection({ title, icon: Icon, iconColor, activities, onMove, onRemove, onAdd }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <h4 className="text-sm font-bold text-slate-800">{title}</h4>
        </div>
        <button
          onClick={onAdd}
          className="text-xs font-semibold text-[#0ea5e9] hover:text-[#1e3a5f] flex items-center gap-1 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Activity</span>
        </button>
      </div>

      {activities.length === 0 ? (
        <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
          No activities planned for this slot. Click 'Add Activity' to schedule something!
        </p>
      ) : (
        <div className="space-y-2">
          {activities.map((act, index) => (
            <div
              key={act.id || index}
              className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 flex items-start justify-between gap-3 group transition"
            >
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800">{act.name}</span>
                  <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500 font-semibold">
                    {act.category || 'Spot'}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{act.description}</p>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{act.duration}</span>
                  </span>
                  <span>&bull;</span>
                  <span className="font-semibold text-slate-700">
                    {act.cost ? formatCurrency(act.cost) : 'Free'}
                  </span>
                </div>
              </div>

              {/* Action buttons (Reorder & Remove) */}
              <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
                <button
                  onClick={() => onMove(index, -1)}
                  disabled={index === 0}
                  className="p-1 rounded hover:bg-slate-200 disabled:opacity-20 text-slate-600"
                  title="Move Up"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onMove(index, 1)}
                  disabled={index === activities.length - 1}
                  className="p-1 rounded hover:bg-slate-200 disabled:opacity-20 text-slate-600"
                  title="Move Down"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onRemove(index)}
                  className="p-1 rounded hover:bg-rose-100 text-rose-500 transition ml-1"
                  title="Remove Activity"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
