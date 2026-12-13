import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Landmark, ArrowRight, Sparkles } from 'lucide-react';
import Badge from './ui/Badge';

export default function PlaceCard({ place = {}, className = '' }) {
  const [imageError, setImageError] = useState(false);

  const {
    id = '',
    name = 'Unnamed Place',
    category = 'Attraction',
    description = '',
    address = '',
    distance = null,
    rating = null,
    priceRange = '',
    imageUrl = '',
    demoData = false,
  } = place;

  // Format price range if numeric or string
  const formattedPriceRange = typeof priceRange === 'number'
    ? '₹'.repeat(Math.min(Math.max(priceRange, 1), 4))
    : priceRange || '';

  return (
    <div
      className={`group relative flex flex-col bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 ${className}`}
    >
      {/* Card Image Area */}
      <div className="relative w-full h-48 bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] overflow-hidden">
        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={name}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/85 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mb-2 border border-white/20">
              <Landmark className="w-6 h-6 text-sky-100" />
            </div>
            <span className="text-xs font-semibold text-sky-100">{category}</span>
          </div>
        )}

        {/* Gradient shadow overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-white/95 text-[#1e3a5f] shadow-sm backdrop-blur-xs">
            {category}
          </span>
        </div>

        {demoData && (
          <div className="absolute top-3 right-3 z-10">
            <Badge variant="warning" size="sm" className="shadow-sm">
              <Sparkles className="w-3 h-3 mr-1" />
              Demo Data
            </Badge>
          </div>
        )}

        {/* Distance Badge on bottom right of image */}
        {distance && (
          <div className="absolute bottom-2.5 right-3 z-10 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium">
            {typeof distance === 'number' ? `${distance} km away` : distance}
          </div>
        )}
      </div>

      {/* Card Content Area */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header Row: Title & Price Range */}
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="font-semibold text-lg text-slate-800 leading-snug line-clamp-1 group-hover:text-[#0ea5e9] transition-colors">
              {name}
            </h3>
            {formattedPriceRange && (
              <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded shrink-0">
                {formattedPriceRange}
              </span>
            )}
          </div>

          {/* Address with MapPin */}
          {address && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500 mb-2.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{address}</span>
            </p>
          )}

          {/* Rating stars (only if rating provided and not demo data) */}
          {rating !== null && rating !== undefined && !demoData && (
            <div className="flex items-center gap-1.5 mb-2.5">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => {
                  const starValue = i + 1;
                  const isFilled = rating >= starValue;
                  const isHalf = !isFilled && rating >= starValue - 0.5;
                  return (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        isFilled
                          ? 'fill-amber-400 text-amber-400'
                          : isHalf
                          ? 'fill-amber-200 text-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-xs font-bold text-slate-700">
                {typeof rating === 'number' ? rating.toFixed(1) : rating}
              </span>
            </div>
          )}

          {/* Short description */}
          {description && (
            <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed mb-4">
              {description}
            </p>
          )}
        </div>

        {/* Footer: View Details link */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
          <Link
            to={`/places/${id}`}
            state={{ placeData: place }}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#1e3a5f] hover:text-[#0ea5e9] transition-colors group-hover:translate-x-0.5 duration-200"
          >
            <span>View Details</span>
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
