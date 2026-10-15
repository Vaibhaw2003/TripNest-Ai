import React from 'react';

export const LoadingSkeleton = ({ variant = 'text', count = 1, className = '' }) => {
  const items = Array.from({ length: count });

  if (variant === 'circle') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {items.map((_, i) => (
          <div
            key={i}
            className="w-12 h-12 rounded-full bg-slate-200 animate-pulse shrink-0"
          />
        ))}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
        {items.map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm animate-pulse"
          >
            <div className="h-48 bg-slate-200 w-full" />
            <div className="p-5 space-y-3">
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-4 bg-slate-200 rounded w-1/2" />
              <div className="pt-2 flex justify-between items-center">
                <div className="h-6 bg-slate-200 rounded w-1/4" />
                <div className="h-8 bg-slate-200 rounded w-1/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <div className={`space-y-6 w-full animate-pulse ${className}`}>
        {/* Hero skeleton */}
        <div className="h-64 sm:h-80 bg-slate-200 rounded-3xl w-full" />
        {/* Content lines */}
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="h-8 bg-slate-200 rounded w-2/5" />
          <div className="h-4 bg-slate-200 rounded w-full" />
          <div className="h-4 bg-slate-200 rounded w-5/6" />
          <div className="h-4 bg-slate-200 rounded w-4/6" />
        </div>
        {/* Sub-cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
          <div className="h-36 bg-slate-200 rounded-xl" />
          <div className="h-36 bg-slate-200 rounded-xl" />
          <div className="h-36 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  // Default 'text' variant
  return (
    <div className={`space-y-2.5 ${className}`}>
      {items.map((_, i) => (
        <div
          key={i}
          className="h-4 bg-slate-200 rounded animate-pulse w-full last:w-4/5"
        />
      ))}
    </div>
  );
};

export default LoadingSkeleton;
