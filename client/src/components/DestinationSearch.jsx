import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, MapPin, Navigation, Loader2, X, ChevronRight } from 'lucide-react';
import { useLocation } from '../context/LocationContext';

const DEFAULT_DESTINATIONS = [
  { name: 'Goa', state: 'Goa, India', lat: 15.2993, lng: 74.1240, type: 'Beaches & Nightlife' },
  { name: 'Jaipur', state: 'Rajasthan, India', lat: 26.9124, lng: 75.7873, type: 'Heritage & Forts' },
  { name: 'Manali', state: 'Himachal Pradesh, India', lat: 32.2432, lng: 77.1892, type: 'Mountains & Snow' },
  { name: 'Kerala (Munnar)', state: 'Kerala, India', lat: 10.0889, lng: 77.0595, type: 'Backwaters & Tea Hills' },
  { name: 'Udaipur', state: 'Rajasthan, India', lat: 24.5854, lng: 73.7125, type: 'Lakes & Palaces' },
  { name: 'Varanasi', state: 'Uttar Pradesh, India', lat: 25.3176, lng: 82.9739, type: 'Spiritual & Ghats' },
  { name: 'Ladakh (Leh)', state: 'Ladakh, India', lat: 34.1526, lng: 77.5771, type: 'Adventure & Monasteries' },
  { name: 'Agra', state: 'Uttar Pradesh, India', lat: 27.1767, lng: 78.0081, type: 'Taj Mahal & Wonders' },
  { name: 'Rishikesh', state: 'Uttarakhand, India', lat: 30.0869, lng: 78.2676, type: 'Yoga & River Rafting' },
  { name: 'Ooty', state: 'Tamil Nadu, India', lat: 11.4102, lng: 76.6950, type: 'Nilgiri Hills & Nature' },
  { name: 'Darjeeling', state: 'West Bengal, India', lat: 27.0410, lng: 88.2663, type: 'Tea Gardens & Views' },
  { name: 'Mumbai', state: 'Maharashtra, India', lat: 19.0760, lng: 72.8777, type: 'Metropolis & Gateway' },
  { name: 'Delhi', state: 'Delhi, India', lat: 28.6139, lng: 77.2090, type: 'Monuments & Street Food' },
  { name: 'Pondicherry', state: 'Puducherry, India', lat: 11.9416, lng: 79.8083, type: 'French Colony & Coast' },
  { name: 'Amritsar', state: 'Punjab, India', lat: 31.6340, lng: 74.8723, type: 'Golden Temple & Culture' },
];

export default function DestinationSearch({
  onSelect,
  placeholder = 'Search destinations, cities, or places...',
  className = '',
  initialValue = '',
}) {
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [locationLoading, setLocationLoading] = useState(false);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const debounceTimerRef = useRef(null);

  const { requestLocation } = useLocation();

  // Filter suggestions with debouncing
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = query.trim().toLowerCase();

    if (!trimmed) {
      setSuggestions(DEFAULT_DESTINATIONS.slice(0, 6));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    debounceTimerRef.current = setTimeout(() => {
      // Local filter
      const matches = DEFAULT_DESTINATIONS.filter(
        (dest) =>
          dest.name.toLowerCase().includes(trimmed) ||
          dest.state.toLowerCase().includes(trimmed) ||
          dest.type.toLowerCase().includes(trimmed)
      );

      // If user typed at least 3 chars and no local match, try nominatim geocoding
      if (matches.length === 0 && trimmed.length >= 3) {
        fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&q=${encodeURIComponent(trimmed)}&limit=5`)
          .then((res) => res.json())
          .then((data) => {
            const externalSuggestions = (data || []).map((item) => ({
              name: item.display_name.split(',')[0],
              state: item.display_name.split(',').slice(1, 3).join(',').trim(),
              lat: parseFloat(item.lat),
              lng: parseFloat(item.lon),
              type: item.type || 'Location',
            }));
            setSuggestions(externalSuggestions);
            setIsLoading(false);
          })
          .catch(() => {
            setSuggestions(matches);
            setIsLoading(false);
          });
      } else {
        setSuggestions(matches);
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query]);

  // Handle outside click to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (destination) => {
    setQuery(destination.name);
    setIsOpen(false);
    setActiveIndex(-1);
    if (onSelect) {
      onSelect({
        name: destination.name,
        state: destination.state,
        lat: destination.lat,
        lng: destination.lng,
      });
    }
  };

  const handleUseMyLocation = async () => {
    setLocationLoading(true);
    try {
      const loc = await requestLocation();
      const userLoc = {
        name: loc.name || 'My Current Location',
        state: 'Detected via GPS',
        lat: loc.lat,
        lng: loc.lng,
      };
      handleSelect(userLoc);
    } catch {
      // Fallback
    } finally {
      setLocationLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    // Index 0 is "Use My Location", indices 1..N are suggestions
    const totalItems = suggestions.length + 1;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((prev) => (prev < totalItems - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : totalItems - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (activeIndex === 0) {
          handleUseMyLocation();
        } else if (activeIndex > 0 && suggestions[activeIndex - 1]) {
          handleSelect(suggestions[activeIndex - 1]);
        } else if (suggestions.length > 0) {
          handleSelect(suggestions[0]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Search Input Box */}
      <div className="relative flex items-center bg-white rounded-xl border border-slate-200 shadow-sm focus-within:border-[#0ea5e9] focus-within:ring-4 focus-within:ring-[#0ea5e9]/15 transition-all duration-200">
        <div className="pl-3.5 pr-2 text-slate-400 flex items-center">
          <MapPin className="w-5 h-5 text-[#0ea5e9]" />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className="w-full py-3 pr-10 text-sm text-slate-800 placeholder-slate-400 bg-transparent outline-none font-medium"
        />

        <div className="pr-3.5 flex items-center gap-1.5 text-slate-400">
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions(DEFAULT_DESTINATIONS.slice(0, 6));
                inputRef.current?.focus();
              }}
              className="p-1 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <Search className="w-4 h-4 text-slate-400" />
        </div>
      </div>

      {/* Suggestions Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50 max-h-80 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150">
          {/* 'Use My Location' option */}
          <button
            type="button"
            onClick={handleUseMyLocation}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-slate-100 transition-colors ${
              activeIndex === 0
                ? 'bg-teal-50 text-[#14b8a6]'
                : 'hover:bg-teal-50/70 text-[#14b8a6]'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center shrink-0">
              {locationLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#14b8a6]" />
              ) : (
                <Navigation className="w-4 h-4 text-[#14b8a6]" />
              )}
            </div>
            <div className="flex-1">
              <span className="text-sm font-semibold block text-slate-800">
                Use My Current Location
              </span>
              <span className="text-xs text-slate-500">
                Find places & stays near you right now
              </span>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
              GPS
            </span>
          </button>

          {/* Loading state indicator */}
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs font-medium text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#0ea5e9]" />
              <span>Finding matching destinations...</span>
            </div>
          )}

          {/* Suggestions List */}
          {!isLoading && suggestions.length > 0 && (
            <div className="py-1">
              <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {query ? 'Suggested Places' : 'Popular Destinations'}
              </div>
              {suggestions.map((dest, idx) => {
                const itemIndex = idx + 1;
                const isSelected = activeIndex === itemIndex;
                return (
                  <button
                    key={`${dest.name}-${idx}`}
                    type="button"
                    onClick={() => handleSelect(dest)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-sky-50 text-[#1e3a5f]'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">
                          {dest.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {dest.state} {dest.type && `• ${dest.type}`}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {/* No results state */}
          {!isLoading && suggestions.length === 0 && query && (
            <div className="py-6 text-center text-slate-500 text-sm">
              <p className="font-medium text-slate-700">No destinations found for "{query}"</p>
              <p className="text-xs text-slate-400 mt-1">Try searching for a different city or state</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
