import React from 'react';
import { Loader2 } from 'lucide-react';

const variantClasses = {
  primary: 'bg-[#1e3a5f] hover:bg-[#152a45] active:bg-[#0f1f33] text-white shadow-sm hover:shadow border border-transparent',
  secondary: 'bg-white hover:bg-slate-50 text-slate-700 hover:text-[#1e3a5f] border-2 border-slate-200 hover:border-[#1e3a5f]',
  accent: 'bg-[#14b8a6] hover:bg-[#0d9488] active:bg-[#0f766e] text-white shadow-sm hover:shadow border border-transparent',
  danger: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white shadow-sm hover:shadow border border-transparent',
  ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-transparent',
};

const sizeClasses = {
  sm: 'px-3 py-1.5 text-xs font-medium rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm font-semibold rounded-xl gap-2',
  lg: 'px-6 py-3 text-base font-semibold rounded-xl gap-2.5',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loading = false,
  disabled = false,
  icon: Icon = null,
  iconPosition = 'left',
  fullWidth = false,
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const isSpinnerActive = isLoading || loading;
  const isDisabled = disabled || isSpinnerActive;
  const selectedVariant = variantClasses[variant] || variantClasses.primary;
  const selectedSize = sizeClasses[size] || sizeClasses.md;

  const iconSizeClass = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const renderIcon = (icon) => {
    if (!icon) return null;
    if (React.isValidElement(icon)) return icon;
    const IconComp = icon;
    return <IconComp className={iconSizeClass} />;
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center font-medium transition-all duration-200 select-none outline-none focus:ring-2 focus:ring-[#0ea5e9]/50 focus:ring-offset-1 active:scale-[0.98] ${
        isDisabled ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
      } ${fullWidth ? 'w-full' : ''} ${selectedVariant} ${selectedSize} ${className}`}
      {...props}
    >
      {isSpinnerActive && (
        <Loader2 className={`animate-spin ${iconSizeClass}`} />
      )}
      {!isSpinnerActive && Icon && iconPosition === 'left' && (
        <span className="inline-flex shrink-0">
          {renderIcon(Icon)}
        </span>
      )}
      {children && <span>{children}</span>}
      {!isSpinnerActive && Icon && iconPosition === 'right' && (
        <span className="inline-flex shrink-0">
          {renderIcon(Icon)}
        </span>
      )}
    </button>
  );
}
