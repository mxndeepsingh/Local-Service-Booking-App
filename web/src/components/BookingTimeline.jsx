import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const STEPS = [
  { key: 'pending', label: 'Booking Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_the_way', label: 'On The Way' },
  { key: 'in_progress', label: 'Work Started' },
  { key: 'completed', label: 'Completed' },
];

export default function BookingTimeline({ status }) {
  if (status === 'cancelled' || status === 'rejected') {
    return (
      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
        This booking was {status}.
      </div>
    );
  }

  const currentIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === status)
  );

  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
        {STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div key={step.key} className="flex-1 min-w-[78px] flex flex-col items-center relative">
              {idx > 0 && (
                <div className="absolute top-3.5 -left-1/2 w-full h-0.5 bg-slate-200 -z-0">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: done ? '100%' : '0%' }}
                    transition={{ duration: 0.35 }}
                    className="h-full bg-brand-600"
                  />
                </div>
              )}
              <div
                className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                  done
                    ? 'bg-brand-600 border-brand-600 text-white'
                    : 'bg-white border-slate-300 text-slate-400'
                } ${isCurrent ? 'ring-4 ring-blue-100' : ''}`}
              >
                {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
              </div>
              <span
                className={`text-[11px] text-center mt-1.5 font-medium leading-tight ${
                  done ? 'text-navy' : 'text-slate-400'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
