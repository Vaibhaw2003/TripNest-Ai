import React from 'react';
import {
  Sunrise,
  Sun,
  Moon,
  Clock,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  MapPin,
  Camera,
  Utensils,
  Landmark,
  Footprints,
  Waves,
  Car,
  Compass,
} from 'lucide-react';

// Activity type icon mapper
function getActivityIcon(type = '') {
  const t = type.toLowerCase();
  if (t.includes('food') || t.includes('lunch') || t.includes('dinner') || t.includes('breakfast') || t.includes('cafe')) {
    return Utensils;
  }
  if (t.includes('monument') || t.includes('heritage') || t.includes('temple') || t.includes('fort') || t.includes('palace')) {
    return Landmark;
  }
  if (t.includes('walk') || t.includes('trek') || t.includes('hike')) {
    return Footprints;
  }
  if (t.includes('beach') || t.includes('water') || t.includes('boat') || t.includes('lake')) {
    return Waves;
  }
  if (t.includes('travel') || t.includes('drive') || t.includes('transit')) {
    return Car;
  }
  if (t.includes('sight') || t.includes('photo') || t.includes('view')) {
    return Camera;
  }
  return Compass;
}

const SECTIONS = [
  {
    key: 'morning',
    title: 'Morning',
    time: '8:00 AM – 12:00 PM',
    icon: Sunrise,
    iconColor: 'text-amber-500',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-400',
  },
  {
    key: 'afternoon',
    title: 'Afternoon',
    time: '12:00 PM – 5:00 PM',
    icon: Sun,
    iconColor: 'text-sky-500',
    bgColor: 'bg-sky-50',
    borderColor: 'border-sky-200',
    dotColor: 'bg-sky-400',
  },
  {
    key: 'evening',
    title: 'Evening',
    time: '5:00 PM onwards',
    icon: Moon,
    iconColor: 'text-indigo-500',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    dotColor: 'bg-indigo-500',
  },
];

export default function ItineraryDay({
  day = {},
  onRemoveActivity,
  onMoveActivity,
  onAddActivity,
  isEditing = false,
  className = '',
}) {
  const {
    day: dayNumber = 1,
    date = '',
    title = '',
    morning = [],
    afternoon = [],
    evening = [],
  } = day;

  const totalActivities =
    (morning?.length || 0) + (afternoon?.length || 0) + (evening?.length || 0);

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-md p-5 sm:p-7 overflow-hidden transition-all duration-200 ${className}`}
    >
      {/* Day Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200 gap-2 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#1e3a5f] text-white flex flex-col items-center justify-center font-bold shadow-sm">
            <span className="text-[10px] tracking-wider uppercase opacity-75">
              Day
            </span>
            <span className="text-lg leading-none">{dayNumber}</span>
          </div>

          <div>
            <h3 className="font-bold text-lg sm:text-xl text-slate-800">
              {title || `Day ${dayNumber} Itinerary`}
            </h3>
            {date && <p className="text-xs sm:text-sm text-slate-500">{date}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
            {totalActivities} {totalActivities === 1 ? 'activity' : 'activities'}
          </span>
          {isEditing && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Edit Mode
            </span>
          )}
        </div>
      </div>

      {/* Sections with Left Timeline Visual */}
      <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-[11px] sm:before:left-[15px] before:top-3 before:bottom-4 before:w-[2px] before:bg-slate-200">
        {SECTIONS.map((sec) => {
          const SectionIcon = sec.icon;
          const activities = day[sec.key] || [];

          return (
            <div key={sec.key} className="relative">
              {/* Timeline Dot Node */}
              <div
                className={`absolute -left-[30px] sm:-left-[35px] top-1 w-5 h-5 rounded-full border-4 border-white ${sec.dotColor} shadow-xs z-10`}
              />

              {/* Section Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`p-1.5 rounded-lg ${sec.bgColor} ${sec.borderColor} border`}
                  >
                    <SectionIcon className={`w-4 h-4 ${sec.iconColor}`} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-slate-800 leading-tight">
                      {sec.title}
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      {sec.time}
                    </span>
                  </div>
                </div>

                <span className="text-xs font-medium text-slate-400">
                  {activities.length} planned
                </span>
              </div>

              {/* Activities List */}
              <div className="space-y-3">
                {activities.map((activity, index) => {
                  const ActivityIcon = getActivityIcon(activity.type || activity.name);
                  const isFirst = index === 0;
                  const isLast = index === activities.length - 1;

                  return (
                    <div
                      key={activity.id || index}
                      className="group relative flex items-start gap-3.5 p-3.5 sm:p-4 bg-slate-50/70 hover:bg-slate-50 rounded-xl border border-slate-200/80 transition-all duration-150"
                    >
                      {/* Icon */}
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-slate-600 shrink-0 shadow-2xs group-hover:text-[#0ea5e9] group-hover:border-[#0ea5e9]/30 transition-colors">
                        <ActivityIcon className="w-4 h-4" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <h5 className="font-semibold text-sm text-slate-800 leading-tight">
                            {activity.name}
                          </h5>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {activity.duration && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200/70">
                                <Clock className="w-3 h-3 text-slate-400" />
                                {activity.duration}
                              </span>
                            )}
                            {activity.cost !== undefined && activity.cost !== null && (
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
                                ₹{typeof activity.cost === 'number' ? activity.cost.toLocaleString('en-IN') : activity.cost}
                              </span>
                            )}
                          </div>
                        </div>

                        {activity.description && (
                          <p className="text-xs text-slate-600 leading-relaxed mb-1">
                            {activity.description}
                          </p>
                        )}

                        {activity.location && (
                          <p className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{activity.location}</span>
                          </p>
                        )}
                      </div>

                      {/* Editing Actions */}
                      {isEditing && (
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                          <button
                            type="button"
                            disabled={isFirst}
                            onClick={() =>
                              onMoveActivity?.(dayNumber, sec.key, index, 'up')
                            }
                            title="Move up"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:hover:text-slate-400 rounded hover:bg-white transition"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isLast}
                            onClick={() =>
                              onMoveActivity?.(dayNumber, sec.key, index, 'down')
                            }
                            title="Move down"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:hover:text-slate-400 rounded hover:bg-white transition"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveActivity?.(dayNumber, sec.key, index, activity.id)
                            }
                            title="Delete activity"
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Empty Section State */}
                {activities.length === 0 && (
                  <div className="text-xs text-slate-400 italic py-2">
                    No activities planned for this period yet.
                  </div>
                )}

                {/* Dashed Add Activity Button */}
                <button
                  type="button"
                  onClick={() => onAddActivity?.(dayNumber, sec.key)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 border-2 border-dashed border-slate-200 hover:border-[#0ea5e9] text-slate-500 hover:text-[#0ea5e9] rounded-xl text-xs font-semibold hover:bg-sky-50/50 transition-all duration-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add activity to {sec.title}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
