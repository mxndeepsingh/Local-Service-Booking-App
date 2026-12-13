import { useQuery } from '@tanstack/react-query';
import { DollarSign, CheckCircle2, Wallet } from 'lucide-react';
import api from '../../api/client';
import StatCard from '../../components/StatCard';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function ServiceBoyEarningsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['service-boy-analytics'],
    queryFn: async () => (await api.get('/analytics/service-boy')).data,
  });

  const s = data?.summary || {};
  const completed = data?.recentCompleted || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Earnings Summary</h1>
        <p className="text-sm text-slate-500">
          Track completed service payouts collected via Cash on Completion
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          index={0}
          title="Total Earnings"
          value={formatCurrency(s.totalEarnings)}
          subtitle="All completed jobs"
          icon={DollarSign}
          accent="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          index={1}
          title="Completed Jobs"
          value={s.completedJobs ?? 0}
          subtitle="Verified completions"
          icon={CheckCircle2}
          accent="bg-blue-50 text-brand-600"
        />
        <StatCard
          index={2}
          title="Settlement Mode"
          value="Cash"
          subtitle="Collected directly on site"
          icon={Wallet}
          accent="bg-indigo-50 text-indigo-600"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-navy">Recent Completed Payouts</h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading earnings...</div>
        ) : completed.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No completed jobs yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {completed.map((b) => (
              <div key={b._id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-navy">
                    {b.bookingCode} — {b.serviceId?.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {b.customerId?.name} • {formatDate(b.completedAt || b.scheduledDate)}
                  </p>
                </div>
                <span className="text-base font-extrabold text-emerald-600">
                  +{formatCurrency(b.price)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
