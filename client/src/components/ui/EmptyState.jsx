import React from 'react';
import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export const EmptyState = ({
  icon: Icon = Compass,
  title = 'No items found',
  description = "We couldn't find any results matching your search or criteria.",
  actionText,
  onAction,
  actionHref,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-white rounded-2xl border border-dashed border-slate-300 max-w-xl mx-auto my-6 ${className}`}
    >
      <div className="w-16 h-16 rounded-2xl bg-sky-50 text-[#0ea5e9] flex items-center justify-center mb-4 shadow-inner">
        <Icon className="w-8 h-8" />
      </div>

      <h3 className="text-xl font-bold text-slate-900 mb-2">
        {title}
      </h3>

      <p className="text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
        {description}
      </p>

      {actionText && (
        actionHref ? (
          <Link
            to={actionHref}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:opacity-90 text-white text-sm font-medium shadow-sm transition-all duration-150"
          >
            {actionText}
          </Link>
        ) : onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a5f] to-[#0ea5e9] hover:opacity-90 text-white text-sm font-medium shadow-sm transition-all duration-150"
          >
            {actionText}
          </button>
        ) : null
      )}
    </div>
  );
};

export default EmptyState;
