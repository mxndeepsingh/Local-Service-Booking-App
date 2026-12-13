export const DEFAULT_SERVICE_IMAGE =
  'https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?w=800&q=80';

export const formatLocalYMD = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const COLORS = {
  primary: '#2563EB',
  primaryLight: '#EFF6FF',
  primaryDark: '#1D4ED8',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  muted: '#94A3B8',
  border: '#E2E8F0',
  surfaceMuted: '#F1F5F9',
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  danger: '#EF4444',
  dangerLight: '#FEF2F2',
};

export const SHADOWS = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
};

export const STATUS_META = {
  pending: { label: 'Booking Placed', color: '#D97706', bg: '#FEF3C7' },
  confirmed: { label: 'Confirmed', color: '#2563EB', bg: '#DBEAFE' },
  assigned: { label: 'Service Boy Assigned', color: '#4F46E5', bg: '#E0E7FF' },
  accepted: { label: 'Accepted', color: '#0891B2', bg: '#CFFAFE' },
  on_the_way: { label: 'On The Way', color: '#7C3AED', bg: '#EDE9FE' },
  in_progress: { label: 'Work Started', color: '#EA580C', bg: '#FFEDD5' },
  completed: { label: 'Completed', color: '#059669', bg: '#D1FAE5' },
  cancelled: { label: 'Cancelled', color: '#64748B', bg: '#F1F5F9' },
  rejected: { label: 'Rejected', color: '#DC2626', bg: '#FEE2E2' },
};

export const CATEGORY_ICON_MAP = {
  zap: 'flash-outline',
  droplets: 'water-outline',
  wind: 'snow-outline',
  sparkles: 'sparkles-outline',
  hammer: 'hammer-outline',
  paintbrush: 'color-palette-outline',
  wrench: 'construct-outline',
};
