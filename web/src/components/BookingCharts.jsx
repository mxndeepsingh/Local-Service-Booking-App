import { useState } from 'react';
import { motion } from 'framer-motion';
import { formatCurrency } from '../utils/formatters';

export default function BookingCharts({ dailyTrend = [], categoryBreakdown = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const maxBookings = Math.max(4, ...dailyTrend.map((d) => d.bookings));
  const yTicks = [maxBookings, Math.ceil(maxBookings / 2), 0];
  const totalCatCount = Math.max(
    1,
    categoryBreakdown.reduce((acc, c) => acc + c.count, 0)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Booking Activity Chart with Y-Axis Gridlines & Hover Tooltip */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-base font-bold text-navy">
              Booking &amp; Completion Volume
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily booking activity across all service categories
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-brand-600" />
              Placed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Completed
            </span>
          </div>
        </div>

        {dailyTrend.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-sm text-slate-400">
            No booking trend data yet
          </div>
        ) : (
          <div className="relative flex gap-3 h-56 pt-4">
            {/* Y-Axis Scale */}
            <div className="flex flex-col justify-between text-[11px] font-mono text-slate-400 pb-6 pr-1 select-none">
              {yTicks.map((tick, i) => (
                <span key={i}>{tick}</span>
              ))}
            </div>

            {/* Plot Area */}
            <div className="relative flex-1 flex flex-col">
              {/* Horizontal Gridlines */}
              <div className="absolute inset-0 bottom-6 flex flex-col justify-between pointer-events-none">
                {yTicks.map((_, i) => (
                  <div key={i} className="border-b border-dashed border-slate-200/80 w-full" />
                ))}
              </div>

              {/* Bars */}
              <div className="relative flex-1 flex items-end gap-2 sm:gap-3 pb-6">
                {dailyTrend.map((day, idx) => {
                  const totalPct = Math.max(6, (day.bookings / maxBookings) * 100);
                  const completedPct =
                    day.completed > 0 ? Math.max(6, (day.completed / maxBookings) * 100) : 0;
                  const label = day._id.slice(5);
                  const isHovered = hoveredIdx === idx;

                  return (
                    <div
                      key={day._id}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="relative flex-1 h-full flex items-end justify-center gap-1 cursor-pointer group"
                    >
                      {isHovered && (
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 bg-navy text-white rounded-lg px-2.5 py-1.5 text-[11px] whitespace-nowrap shadow-lg pointer-events-none">
                          <p className="font-semibold">{day._id}</p>
                          <p className="text-slate-300">
                            {day.bookings} placed • {day.completed} done ({formatCurrency(day.revenue)})
                          </p>
                        </div>
                      )}
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${totalPct}%` }}
                        transition={{ duration: 0.4, delay: idx * 0.04, ease: 'easeOut' }}
                        className={`w-3.5 sm:w-4 rounded-t-md transition-colors ${
                          isHovered ? 'bg-brand-700' : 'bg-brand-600/90'
                        }`}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${completedPct}%` }}
                        transition={{ duration: 0.4, delay: idx * 0.04 + 0.05, ease: 'easeOut' }}
                        className={`w-3.5 sm:w-4 rounded-t-md transition-colors ${
                          isHovered ? 'bg-emerald-600' : 'bg-emerald-500/90'
                        }`}
                      />
                      <span className="absolute -bottom-6 text-[11px] font-mono text-slate-500">
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Category Demand Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-6 flex flex-col">
        <h2 className="font-display text-base font-bold text-navy">Demand by Category</h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-5">Share of total bookings &amp; revenue</p>

        {categoryBreakdown.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
            No category data yet
          </div>
        ) : (
          <div className="space-y-4">
            {categoryBreakdown.map((cat, idx) => {
              const pct = Math.round((cat.count / totalCatCount) * 100);
              return (
                <div key={cat._id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-navy flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color || '#2563EB' }}
                      />
                      {cat._id}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {cat.count} ({pct}%) • {formatCurrency(cat.revenue)}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.45, delay: idx * 0.05, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: cat.color || '#2563EB' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
