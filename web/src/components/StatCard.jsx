import { motion } from 'framer-motion';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'bg-slate-100 text-slate-700',
  index = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: index * 0.04, ease: 'easeOut' }}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-5 flex items-start justify-between gap-4 hover:border-slate-300/80 transition-colors"
    >
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
          {title}
        </p>
        <p className="font-display text-2xl sm:text-[26px] font-bold text-navy mt-1.5 tabular-nums tracking-tight">
          {value}
        </p>
        {subtitle && <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
          <Icon className="w-4 h-4" />
        </div>
      )}
    </motion.div>
  );
}
