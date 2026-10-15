import React, { useState } from 'react';
import {
  Wallet,
  AlertTriangle,
  CheckCircle2,
  Building,
  UtensilsCrossed,
  Car,
  Camera,
  Layers,
  PieChart,
  BarChart3,
} from 'lucide-react';

const CATEGORY_META = {
  accommodation: {
    label: 'Accommodation',
    color: '#0ea5e9', // Blue
    tailwindBg: 'bg-sky-500',
    icon: Building,
  },
  food: {
    label: 'Food & Dining',
    color: '#f97316', // Orange
    tailwindBg: 'bg-orange-500',
    icon: UtensilsCrossed,
  },
  transportation: {
    label: 'Transportation',
    color: '#22c55e', // Green
    tailwindBg: 'bg-green-500',
    icon: Car,
  },
  activities: {
    label: 'Activities & Tours',
    color: '#a855f7', // Purple
    tailwindBg: 'bg-purple-500',
    icon: Camera,
  },
  other: {
    label: 'Other & Miscellaneous',
    color: '#64748b', // Gray
    tailwindBg: 'bg-slate-500',
    icon: Layers,
  },
};

export default function BudgetSummary({
  budget = 50000,
  breakdown = {
    accommodation: 20000,
    food: 12000,
    transportation: 8000,
    activities: 6000,
    other: 2000,
  },
  currency = '₹',
  className = '',
}) {
  const [viewMode, setViewMode] = useState('both'); // 'bars', 'donut', 'both'

  const categories = Object.keys(CATEGORY_META);

  // Compute total estimated cost
  const estimatedTotal = categories.reduce((sum, key) => {
    return sum + (Number(breakdown[key]) || 0);
  }, 0);

  const diff = budget - estimatedTotal;
  const isOverBudget = diff < 0;
  const overAmount = Math.abs(diff);

  // Percent of total spent
  const spentPercentage = budget > 0 ? Math.round((estimatedTotal / budget) * 100) : 0;

  // Build CSS conic-gradient string for donut chart
  let cumulative = 0;
  const gradientStops = categories.map((key) => {
    const val = Number(breakdown[key]) || 0;
    const pct = estimatedTotal > 0 ? (val / estimatedTotal) * 100 : 0;
    const start = cumulative;
    cumulative += pct;
    const end = cumulative;
    const color = CATEGORY_META[key].color;
    return `${color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
  });

  const conicStyle = {
    background:
      estimatedTotal > 0
        ? `conic-gradient(${gradientStops.join(', ')})`
        : '#e2e8f0',
  };

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-md p-5 sm:p-7 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200 gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1e3a5f] text-white flex items-center justify-center shadow-sm">
            <Wallet className="w-5 h-5 text-[#0ea5e9]" />
          </div>
          <div>
            <h3 className="font-bold text-lg sm:text-xl text-slate-800">
              Trip Budget Summary
            </h3>
            <p className="text-xs text-slate-500">
              Allocated budget vs. estimated expenses
            </p>
          </div>
        </div>

        {/* View Switcher buttons */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('both')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'both'
                ? 'bg-white text-[#1e3a5f] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setViewMode('bars')}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'bars'
                ? 'bg-white text-[#1e3a5f] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Bars</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('donut')}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'donut'
                ? 'bg-white text-[#1e3a5f] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieChart className="w-3.5 h-3.5" />
            <span>Donut</span>
          </button>
        </div>
      </div>

      {/* Top 3 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        {/* Total Budget */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-xs font-medium text-slate-500 block mb-1">
            Total Budget
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-[#1e3a5f]">
            {currency}
            {budget.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Estimated Total */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-xs font-medium text-slate-500 block mb-1">
            Estimated Expenses
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-800">
            {currency}
            {estimatedTotal.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Remaining / Overspent */}
        <div
          className={`p-4 rounded-xl border ${
            isOverBudget
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="text-xs font-medium block mb-1 opacity-80">
            {isOverBudget ? 'Over Budget' : 'Remaining Budget'}
          </span>
          <span className="text-xl sm:text-2xl font-extrabold">
            {isOverBudget ? '-' : '+'}
            {currency}
            {overAmount.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Over / Under Budget Alert Banner */}
      {isOverBudget ? (
        <div className="flex items-center gap-3 p-3.5 mb-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>
            Warning: Your estimated expenses exceed your budget by{' '}
            <strong>
              {currency}
              {overAmount.toLocaleString('en-IN')}
            </strong>
            . Consider opting for budget stays or lowering activity expenses.
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-3.5 mb-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Great news! You are within your budget with{' '}
            <strong>
              {currency}
              {diff.toLocaleString('en-IN')}
            </strong>{' '}
            remaining for spontaneous adventures.
          </span>
        </div>
      )}

      {/* Main Breakdown Section */}
      <div
        className={`grid gap-8 items-center ${
          viewMode === 'both' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {/* Category Progress Bars */}
        {(viewMode === 'bars' || viewMode === 'both') && (
          <div
            className={`space-y-4 ${
              viewMode === 'both' ? 'lg:col-span-7' : 'w-full'
            }`}
          >
            <h4 className="font-semibold text-sm text-slate-700 mb-2">
              Expense Breakdown by Category
            </h4>

            {categories.map((key) => {
              const meta = CATEGORY_META[key];
              const CategoryIcon = meta.icon;
              const amount = Number(breakdown[key]) || 0;
              const percentage =
                estimatedTotal > 0
                  ? Math.round((amount / estimatedTotal) * 100)
                  : 0;

              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <CategoryIcon className="w-4 h-4 text-slate-500" />
                      <span className="font-medium text-slate-700">
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-semibold">
                      <span className="text-slate-800">
                        {currency}
                        {amount.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-slate-400 font-normal w-10 text-right">
                        {percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Conic-gradient Donut Chart Alternative */}
        {(viewMode === 'donut' || viewMode === 'both') && (
          <div
            className={`flex flex-col items-center justify-center p-4 ${
              viewMode === 'both' ? 'lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0' : 'w-full'
            }`}
          >
            <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full flex items-center justify-center shadow-inner" style={conicStyle}>
              {/* Inner Cutout for Donut effect */}
              <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-white shadow-md flex flex-col items-center justify-center text-center p-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Spent
                </span>
                <span className="text-base sm:text-lg font-extrabold text-[#1e3a5f]">
                  {currency}
                  {estimatedTotal.toLocaleString('en-IN')}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                    spentPercentage > 100
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {spentPercentage}% of budget
                </span>
              </div>
            </div>

            {/* Quick legend below donut */}
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 mt-4 max-w-xs text-[11px] text-slate-600">
              {categories.map((key) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_META[key].color }}
                  />
                  <span>{CATEGORY_META[key].label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
