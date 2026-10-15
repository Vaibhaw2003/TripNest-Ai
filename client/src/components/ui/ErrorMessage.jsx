import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export const ErrorMessage = ({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again later.',
  onRetry,
  retryText = 'Try Again',
  className = '',
}) => {
  const displayMessage = typeof message === 'string' ? message : message?.message || 'An error occurred';

  return (
    <div
      className={`rounded-2xl border border-rose-200 bg-rose-50/70 p-6 sm:p-8 text-center max-w-lg mx-auto ${className}`}
      role="alert"
    >
      <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>

      <h3 className="text-lg font-semibold text-rose-900 mb-2">
        {title}
      </h3>

      <p className="text-sm text-rose-700 leading-relaxed mb-6">
        {displayMessage}
      </p>

      {onRetry && (
        <button
          onClick={onRetry}
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{retryText}</span>
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
