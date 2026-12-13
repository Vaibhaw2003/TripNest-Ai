import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  Wifi,
  UtensilsCrossed,
  Car,
  Waves,
  Heart,
  ExternalLink,
  Building,
  Sparkles,
  Info,
} from 'lucide-react';
import Badge from './ui/Badge';
import Button from './ui/Button';

// Validate URL helper
function isValidExternalUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function HotelCard({
  hotel = {},
  onSave,
  isSaved = false,
  className = '',
}) {
  const [imageError, setImageError] = useState(false);
  const [saved, setSaved] = useState(isSaved);

  const {
    id = '',
    name = 'Comfort Stay',
    propertyType = 'Hotel',
    description = '',
    address = '',
    distance = null,
    rating = null,
    reviewsCount = null,
    priceEstimate = null,
    currency = '₹',
    imageUrl = '',
    amenities = [],
    externalUrl = '',
    demoData = false,
  } = hotel;

  const handleSaveToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nextSaved = !saved;
    setSaved(nextSaved);
    if (onSave) {
      onSave(hotel, nextSaved);
    }
  };

  // Amenities mapping
  const renderAmenity = (amenity) => {
    const key = (amenity || '').toLowerCase();
    if (key.includes('wifi') || key.includes('wi-fi') || key.includes('internet')) {
      return (
        <span key="wifi" className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md" title="Free Wi-Fi">
          <Wifi className="w-3.5 h-3.5 text-[#0ea5e9]" />
          <span>Wi-Fi</span>
        </span>
      );
    }
    if (key.includes('food') || key.includes('restaurant') || key.includes('dining')) {
      return (
        <span key="restaurant" className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md" title="Restaurant">
          <UtensilsCrossed className="w-3.5 h-3.5 text-amber-500" />
          <span>Restaurant</span>
        </span>
      );
    }
    if (key.includes('parking') || key.includes('car')) {
      return (
        <span key="parking" className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md" title="Free Parking">
          <Car className="w-3.5 h-3.5 text-emerald-500" />
          <span>Parking</span>
        </span>
      );
    }
    if (key.includes('pool') || key.includes('swim') || key.includes('waves')) {
      return (
        <span key="pool" className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md" title="Swimming Pool">
          <Waves className="w-3.5 h-3.5 text-sky-500" />
          <span>Pool</span>
        </span>
      );
    }
    return (
      <span key={amenity} className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
        <span>{amenity}</span>
      </span>
    );
  };

  const hasValidExternalUrl = isValidExternalUrl(externalUrl);

  return (
    <div
      className={`group relative flex flex-col md:flex-row bg-white rounded-2xl border border-slate-200/90 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 overflow-hidden ${className}`}
    >
      {/* Hotel Image Area */}
      <div className="relative md:w-72 lg:w-80 h-56 md:h-auto shrink-0 bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] overflow-hidden">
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
              <Building className="w-6 h-6 text-sky-100" />
            </div>
            <span className="text-xs font-semibold text-sky-100">{propertyType}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none md:hidden" />

        {/* Property Type Badge */}
        <div className="absolute top-3 left-3 z-10">
          <span className="px-3 py-1 text-xs font-bold rounded-full bg-white/95 text-[#1e3a5f] shadow-sm backdrop-blur-xs">
            {propertyType}
          </span>
        </div>

        {/* Demo Data Badge */}
        {demoData && (
          <div className="absolute top-3 right-14 z-10">
            <Badge variant="warning" size="sm" className="shadow-sm">
              <Sparkles className="w-3 h-3 mr-1" />
              Demo Data
            </Badge>
          </div>
        )}

        {/* Heart / Save Button */}
        <button
          type="button"
          onClick={handleSaveToggle}
          aria-label={saved ? 'Remove from saved' : 'Save hotel'}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-600 hover:text-rose-500 shadow-md flex items-center justify-center transition-all duration-200 active:scale-90"
        >
          <Heart
            className={`w-5 h-5 transition-colors ${
              saved ? 'fill-rose-500 text-rose-500' : 'text-slate-600 hover:text-rose-500'
            }`}
          />
        </button>

        {/* Distance Badge */}
        {distance && (
          <div className="absolute bottom-3 right-3 z-10 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-xs text-white text-xs font-medium">
            {typeof distance === 'number' ? `${distance} km away` : distance}
          </div>
        )}
      </div>

      {/* Hotel Information Area */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Title & Rating */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2">
            <h3 className="font-bold text-xl text-slate-800 group-hover:text-[#0ea5e9] transition-colors">
              {name}
            </h3>

            {/* Rating Stars */}
            {rating !== null && rating !== undefined && !demoData && (
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                </div>
                <span className="text-sm font-bold text-slate-800">
                  {typeof rating === 'number' ? rating.toFixed(1) : rating}
                </span>
                {reviewsCount && (
                  <span className="text-xs text-slate-500">
                    ({reviewsCount} reviews)
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Address */}
          {address && (
            <p className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 mb-3">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="line-clamp-1">{address}</span>
            </p>
          )}

          {/* Description */}
          {description && (
            <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-4">
              {description}
            </p>
          )}

          {/* Amenities Row */}
          {amenities && amenities.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {amenities.slice(0, 5).map((amenity) => renderAmenity(amenity))}
              {amenities.length > 5 && (
                <span className="text-xs text-slate-500 self-center font-medium">
                  +{amenities.length - 5} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Pricing & Call-to-action Row */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Price Estimate */}
          <div>
            {priceEstimate ? (
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-[#1e3a5f]">
                    {currency}
                    {typeof priceEstimate === 'number'
                      ? priceEstimate.toLocaleString('en-IN')
                      : priceEstimate}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    / night
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <Info className="w-3 h-3 shrink-0" />
                  <span>Estimated price • Taxes & fees may vary</span>
                </p>
              </div>
            ) : (
              <span className="text-xs text-slate-400 italic">
                Price available on booking site
              </span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            <Link to={`/places/${id}`} state={{ placeData: hotel }}>
              <Button variant="secondary" size="md">
                View Details
              </Button>
            </Link>

            {hasValidExternalUrl && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block"
              >
                <Button
                  variant="primary"
                  size="md"
                  icon={ExternalLink}
                  iconPosition="right"
                >
                  Book on Partner Site
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
