import { STATUS_CONFIG } from '../utils/formatters';

export default function StatusBadge({ status, showDot = true }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    shortLabel: status,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.badgeClass}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />}
      {cfg.label}
    </span>
  );
}
