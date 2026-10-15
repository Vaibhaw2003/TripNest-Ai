import React, { useState } from 'react';
import {
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  RotateCcw,
  Star,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import Button from './ui/Button';

const CATEGORY_OPTIONS = [
  'Monuments & Heritage',
  'Nature & Wildlife',
  'Beaches & Coastal',
  'Temples & Spiritual',
  'Adventure & Treks',
  'Food & Nightlife',
  'Art & Culture',
];

const PROPERTY_TYPES = [
  'Hotel',
  'Resort',
  'Homestay',
  'Villa',
  'Hostel',
  'Heritage Haveli',
];

const AMENITY_OPTIONS = [
  'Free Wi-Fi',
  'Swimming Pool',
  'Restaurant',
  'Free Parking',
  'Air Conditioning',
  'Complimentary Breakfast',
  'Pet Friendly',
];

const DISTANCE_OPTIONS = [
  { label: 'Any distance', value: '' },
  { label: 'Within 1 km', value: '1' },
  { label: 'Within 5 km', value: '5' },
  { label: 'Within 10 km', value: '10' },
  { label: 'Within 25 km', value: '25' },
  { label: 'Within 50 km', value: '50' },
];

const RATING_OPTIONS = [
  { label: '4.5 & up', value: 4.5 },
  { label: '4.0 & up', value: 4.0 },
  { label: '3.5 & up', value: 3.5 },
  { label: '3.0 & up', value: 3.0 },
];

export default function FilterPanel({
  filters = {},
  onFilterChange,
  isOpen = false,
  onClose,
  totalResults = null,
  className = '',
}) {
  // Collapsible sections state
  const [openSections, setOpenSections] = useState({
    category: true,
    price: true,
    distance: true,
    rating: true,
    propertyType: false,
    amenities: false,
  });

  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleCheckboxChange = (group, item) => {
    const currentList = Array.isArray(filters[group]) ? [...filters[group]] : [];
    const index = currentList.indexOf(item);
    if (index > -1) {
      currentList.splice(index, 1);
    } else {
      currentList.push(item);
    }
    onFilterChange?.({ ...filters, [group]: currentList });
  };

  const handleValueChange = (key, value) => {
    onFilterChange?.({ ...filters, [key]: value });
  };

  const handleClearAll = () => {
    onFilterChange?.({
      categories: [],
      minPrice: '',
      maxPrice: '',
      distance: '',
      rating: '',
      propertyTypes: [],
      amenities: [],
    });
  };

  const hasActiveFilters = Boolean(
    (filters.categories && filters.categories.length > 0) ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.distance ||
    filters.rating ||
    (filters.propertyTypes && filters.propertyTypes.length > 0) ||
    (filters.amenities && filters.amenities.length > 0)
  );

  const filterContent = (
    <div className="space-y-5">
      {/* Header for Desktop */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2 text-[#1e3a5f] font-bold">
          <SlidersHorizontal className="w-5 h-5 text-[#0ea5e9]" />
          <span>Filters</span>
          {totalResults !== null && (
            <span className="text-xs font-normal text-slate-500">
              ({totalResults} items)
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 p-1 rounded transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All</span>
          </button>
        )}
      </div>

      {/* 1. Category Section */}
      <div className="border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('category')}
          className="flex items-center justify-between w-full text-left font-semibold text-sm text-slate-800 hover:text-[#0ea5e9] py-1"
        >
          <span>Category</span>
          {openSections.category ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.category && (
          <div className="mt-3 space-y-2">
            {CATEGORY_OPTIONS.map((cat) => {
              const isChecked = filters.categories?.includes(cat) || false;
              return (
                <label
                  key={cat}
                  className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer select-none hover:text-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleCheckboxChange('categories', cat)}
                    className="w-4 h-4 rounded text-[#0ea5e9] focus:ring-[#0ea5e9] border-slate-300 transition"
                  />
                  <span>{cat}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Price Range Section */}
      <div className="border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="flex items-center justify-between w-full text-left font-semibold text-sm text-slate-800 hover:text-[#0ea5e9] py-1"
        >
          <span>Price Range (₹)</span>
          {openSections.price ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.price && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-500 font-medium block mb-1">
                  Min (₹)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={filters.minPrice || ''}
                  onChange={(e) => handleValueChange('minPrice', e.target.value)}
                  className="w-full text-xs sm:text-sm px-2.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-[#0ea5e9] focus:ring-2 focus:ring-[#0ea5e9]/20"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 font-medium block mb-1">
                  Max (₹)
                </label>
                <input
                  type="number"
                  placeholder="10000+"
                  value={filters.maxPrice || ''}
                  onChange={(e) => handleValueChange('maxPrice', e.target.value)}
                  className="w-full text-xs sm:text-sm px-2.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-[#0ea5e9] focus:ring-2 focus:ring-[#0ea5e9]/20"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Distance Section */}
      <div className="border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('distance')}
          className="flex items-center justify-between w-full text-left font-semibold text-sm text-slate-800 hover:text-[#0ea5e9] py-1"
        >
          <span>Distance from Location</span>
          {openSections.distance ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.distance && (
          <div className="mt-3">
            <select
              value={filters.distance || ''}
              onChange={(e) => handleValueChange('distance', e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-200 rounded-lg outline-none bg-white focus:border-[#0ea5e9] focus:ring-2 focus:ring-[#0ea5e9]/20 text-slate-700"
            >
              {DISTANCE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 4. Rating Section */}
      <div className="border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('rating')}
          className="flex items-center justify-between w-full text-left font-semibold text-sm text-slate-800 hover:text-[#0ea5e9] py-1"
        >
          <span>Guest Rating</span>
          {openSections.rating ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.rating && (
          <div className="mt-3 space-y-2">
            {RATING_OPTIONS.map((r) => {
              const isSelected = String(filters.rating) === String(r.value);
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => handleValueChange('rating', isSelected ? '' : r.value)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs sm:text-sm border transition-colors ${
                    isSelected
                      ? 'border-[#0ea5e9] bg-sky-50 text-[#1e3a5f] font-semibold'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{r.label}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#0ea5e9]" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Property Type Section */}
      <div className="border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('propertyType')}
          className="flex items-center justify-between w-full text-left font-semibold text-sm text-slate-800 hover:text-[#0ea5e9] py-1"
        >
          <span>Property Type</span>
          {openSections.propertyType ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.propertyType && (
          <div className="mt-3 space-y-2">
            {PROPERTY_TYPES.map((type) => {
              const isChecked = filters.propertyTypes?.includes(type) || false;
              return (
                <label
                  key={type}
                  className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer select-none hover:text-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleCheckboxChange('propertyTypes', type)}
                    className="w-4 h-4 rounded text-[#0ea5e9] focus:ring-[#0ea5e9] border-slate-300 transition"
                  />
                  <span>{type}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Amenities Section */}
      <div className="pb-2">
        <button
          type="button"
          onClick={() => toggleSection('amenities')}
          className="flex items-center justify-between w-full text-left font-semibold text-sm text-slate-800 hover:text-[#0ea5e9] py-1"
        >
          <span>Amenities</span>
          {openSections.amenities ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.amenities && (
          <div className="mt-3 space-y-2">
            {AMENITY_OPTIONS.map((amenity) => {
              const isChecked = filters.amenities?.includes(amenity) || false;
              return (
                <label
                  key={amenity}
                  className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer select-none hover:text-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleCheckboxChange('amenities', amenity)}
                    className="w-4 h-4 rounded text-[#0ea5e9] focus:ring-[#0ea5e9] border-slate-300 transition"
                  />
                  <span>{amenity}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block w-72 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 sticky top-20 self-start ${className}`}
      >
        {filterContent}
      </aside>

      {/* Mobile Drawer / Bottom Sheet */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onClose}
          />

          {/* Bottom Sheet Card */}
          <div className="relative bg-white rounded-t-3xl shadow-2xl p-6 max-h-[85vh] overflow-y-auto z-10 flex flex-col animate-in slide-in-from-bottom duration-300">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-[#0ea5e9]" />
                <h3 className="font-bold text-lg text-[#1e3a5f]">Filters</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter controls */}
            <div className="flex-1 overflow-y-auto">{filterContent}</div>

            {/* Mobile Footer Apply Button */}
            <div className="pt-4 mt-4 border-t border-slate-200 flex items-center gap-3 sticky bottom-0 bg-white z-10">
              <Button
                variant="secondary"
                size="md"
                onClick={handleClearAll}
                className="flex-1"
              >
                Clear All
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={onClose}
                className="flex-1"
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
