import React, { useState, useEffect } from 'react';
import { Navigation, Loader2, Check, AlertCircle } from 'lucide-react';
import { useLocation } from '../context/LocationContext';

export default function LocationPermissionButton({
  onLocationAcquired,
  className = '',
  size = 'md',
  variant = 'teal', // 'teal', 'outline', 'ghost'
}) {
  const { location, loading: contextLoading, error: contextError, requestLocation } = useLocation();
  const [localLoading, setLocalLoading] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const isLoading = contextLoading || localLoading;

  useEffect(() => {
    let timer;
    if (successInfo) {
      timer = setTimeout(() => {
        setSuccessInfo(null);
      }, 4000);
    }
    return () => clearTimeout(timer);
  }, [successInfo]);

  const handleRequestLocation = async () => {
    setErrorMessage(null);
    setLocalLoading(true);
    try {
      const loc = await requestLocation();
      const coordsText = loc ? `${loc.lat.toFixed(2)}°, ${loc.lng.toFixed(2)}°` : 'Location acquired';
      setSuccessInfo(coordsText);
      if (onLocationAcquired && loc) {
        onLocationAcquired(loc);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Permission denied or location unavailable');
    } finally {
      setLocalLoading(false);
    }
  };

  const buttonStyles = {
    teal: 'bg-[#14b8a6] hover:bg-[#0d9488] active:bg-[#0f766e] text-white shadow-md hover:shadow-lg focus:ring-[#14b8a6]/40',
    outline: 'border-2 border-[#14b8a6] text-[#14b8a6] hover:bg-[#14b8a6]/10 active:bg-[#14b8a6]/20 bg-white focus:ring-[#14b8a6]/40',
    ghost: 'text-[#14b8a6] hover:bg-[#14b8a6]/10 active:bg-[#14b8a6]/20 bg-transparent focus:ring-[#14b8a6]/40',
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2 text-sm rounded-xl gap-2',
    lg: 'px-5 py-2.5 text-base rounded-xl gap-2.5',
  };

  const selectedVariant = buttonStyles[variant] || buttonStyles.teal;
  const selectedSize = sizeStyles[size] || sizeStyles.md;

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleRequestLocation}
        disabled={isLoading}
        className={`inline-flex items-center justify-center font-medium transition-all duration-200 outline-none focus:ring-4 select-none cursor-pointer active:scale-[0.98] ${
          isLoading ? 'opacity-75 cursor-wait' : ''
        } ${selectedVariant} ${selectedSize} ${className}`}
        title="Request current location"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-current" />
            <span>Getting location...</span>
          </>
        ) : successInfo ? (
          <>
            <Check className="w-4 h-4 text-emerald-100" />
            <span className="font-semibold">{successInfo}</span>
          </>
        ) : (
          <>
            <Navigation className="w-4 h-4 text-current" />
            <span>Use My Location</span>
          </>
        )}
      </button>

      {/* Error state message */}
      {(errorMessage || contextError) && !isLoading && !successInfo && (
        <div className="flex items-center gap-1.5 text-xs text-rose-600 bg-rose-50 px-2 py-1 rounded-md border border-rose-200 mt-1 max-w-xs animate-in fade-in">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{errorMessage || contextError}</span>
        </div>
      )}
    </div>
  );
}
