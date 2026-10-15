import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, MapPin, Search } from 'lucide-react';

export const NotFound = () => {
  return (
    <div className="flex-1 flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Visual Illustration */}
        <div className="relative mx-auto w-36 h-36 flex items-center justify-center">
          <div className="absolute inset-0 bg-sky-100 rounded-full animate-ping opacity-25" />
          <div className="relative w-32 h-32 rounded-3xl bg-gradient-to-tr from-[#1e3a5f] to-[#0ea5e9] flex items-center justify-center text-white shadow-xl shadow-sky-500/20">
            <Compass className="w-16 h-16 animate-pulse" />
          </div>
          <span className="absolute -bottom-2 -right-2 bg-rose-500 text-white font-extrabold text-xs px-2.5 py-1 rounded-full shadow-md">
            404
          </span>
        </div>

        {/* Text Details */}
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1e3a5f] tracking-tight">
            Lost in Destination?
          </h1>
          <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
            The page or travel route you are looking for has been moved, renamed, or doesn't exist in our itinerary.
          </p>
        </div>

        {/* Navigation CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:opacity-90 text-white font-medium text-sm shadow-md transition-all duration-150"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/explore"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors duration-150 shadow-sm"
          >
            <Compass className="w-4 h-4 text-sky-500" />
            <span>Explore Places</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
