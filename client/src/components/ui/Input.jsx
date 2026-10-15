import React, { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

const Input = forwardRef(function Input(
  {
    label,
    placeholder,
    error,
    helperText,
    icon: Icon = null,
    variant = 'default',
    className = '',
    id,
    disabled = false,
    required = false,
    type = 'text',
    ...props
  },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  const variantStyles = {
    default: 'bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-[#0ea5e9] focus:ring-[#0ea5e9]/20',
    filled: 'bg-slate-100 border-transparent text-slate-800 placeholder-slate-400 hover:bg-slate-200/70 focus:bg-white focus:border-[#0ea5e9] focus:ring-[#0ea5e9]/20',
  };

  const selectedVariant = variantStyles[variant] || variantStyles.default;

  return (
    <div className="w-full text-left space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
          {required && <span className="text-rose-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative rounded-xl shadow-xs">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            {typeof Icon === 'function' ? <Icon className="w-4 h-4" /> : Icon}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          className={`w-full text-sm rounded-xl border transition-all duration-200 outline-none py-2.5 focus:ring-4 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${error ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-rose-400 text-rose-900 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-200/50'
              : selectedVariant
          } ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''} ${className}`}
          {...props}
        />

        {error && (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-rose-500">
            <AlertCircle className="w-4 h-4" />
          </div>
        )}
      </div>

      {error ? (
        <p className="text-xs text-rose-600 flex items-center gap-1 mt-1">
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
});

export default Input;
