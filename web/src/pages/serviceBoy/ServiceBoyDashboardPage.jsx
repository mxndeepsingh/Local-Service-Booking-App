import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  BellRing,
  CheckCircle2,
  Navigation,
  Wrench,
  DollarSign,
  MapPin,
  Phone,
  ArrowUpRight,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import BookingTimeline from '../../components/BookingTimeline';
import { StatGridSkeleton, TableSkeleton } from '../../components/SkeletonLoader';
import { useToast } from '../../components/ToastProvider';
import { formatCurrency, buildMapsUrl } from '../../utils/formatters';

export default function ServiceBoyDashboardPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['service-boy-analytics'],
    queryFn: async () => (await api.get('/analytics/service-boy')).data,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.put(`/bookings/${id}/status`, { status }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['service-boy-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      showToast({ title: 'Job Updated', message: res.data.message, type: 'success' });
    },
    onError: (err) =>
      showToast({ title: 'Action failed', message: getErrorMessage(err), type: 'error' }),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <StatGridSkeleton count={4} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  const s = data?.summary || {};
  const todaysJobs = data?.todaysJobs || [];
  const nextJob = todaysJobs.find((j) => j.status !== 'completed') || todaysJobs[0];

  const getNextAction = (status) => {
    if (status === 'assigned')
      return { next: 'accepted', label: 'Accept Assignment', cls: 'bg-brand-600 hover:bg-brand-700 text-white' };
    if (status === 'accepted')
      return { next: 'on_the_way', label: 'Mark On The Way', cls: 'bg-violet-600 hover:bg-violet-700 text-white' };
    if (status === 'on_the_way')
      return { next: 'in_progress', label: 'Start Work', cls: 'bg-orange-600 hover:bg-orange-700 text-white' };
    if (status === 'in_progress')
      return { next: 'completed', label: 'Complete & Collect Cash', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white' };
    return null;
  };

  const nextAction = nextJob ? getNextAction(nextJob.status) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy tracking-tight">
            Field Dispatch Home
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Today&apos;s route, active service updates, and cash payouts
          </p>
        </div>
        <Link
          to="/service-boy/jobs"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-soft self-start"
        >
          All Assigned Jobs
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Primary 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          index={0}
          title="Today's Route"
          value={s.todaysCount ?? 0}
          subtitle={`${s.pendingAssignments ?? 0} pending acceptance`}
          icon={CalendarClock}
          accent="bg-blue-50 text-brand-600"
        />
        <StatCard
          index={1}
          title="Active In Field"
          value={(s.acceptedJobs ?? 0) + (s.activeJobs ?? 0)}
          subtitle={`${s.acceptedJobs ?? 0} accepted • ${s.activeJobs ?? 0} underway`}
          icon={Navigation}
          accent="bg-violet-50 text-violet-600"
        />
        <StatCard
          index={2}
          title="Completed Jobs"
          value={s.completedJobs ?? 0}
          subtitle="Verified service completions"
          icon={CheckCircle2}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          index={3}
          title="Total Earnings"
          value={formatCurrency(s.totalEarnings)}
          subtitle="Cash collected on completion"
          icon={DollarSign}
          accent="bg-emerald-50 text-emerald-700"
        />
      </div>

      {/* Up Next / Active Priority Job Card */}
      {nextJob && (
        <div className="bg-white rounded-2xl border border-blue-200/80 shadow-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">
                Up Next Today • {nextJob.scheduledTime}
              </span>
              <h2 className="font-display text-lg font-bold text-navy mt-0.5">
                {nextJob.serviceId?.name}
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-slate-500">
                {nextJob.bookingCode}
              </span>
              <StatusBadge status={nextJob.status} />
            </div>
          </div>

          <BookingTimeline status={nextJob.status} />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1 text-xs text-slate-600">
              <p className="font-semibold text-navy">
                Customer: {nextJob.customerId?.name} •{' '}
                <a href={`tel:${nextJob.customerId?.phone}`} className="text-brand-600 underline">
                  {nextJob.customerId?.phone}
                </a>
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-600 mt-0.5 shrink-0" />
                <span>{nextJob.address?.fullAddress}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={`tel:${nextJob.customerId?.phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy"
              >
                <Phone className="w-3.5 h-3.5" />
                Call
              </a>
              <a
                href={buildMapsUrl(nextJob.address)}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy"
              >
                Google Maps
              </a>
              {nextAction && (
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ id: nextJob._id, status: nextAction.next })}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors ${nextAction.cls}`}
                >
                  {nextAction.label}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Today's Full Schedule */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-navy">Today&apos;s Scheduled Jobs</h2>
            <p className="text-xs text-slate-500">
              {s.pendingAssignments > 0
                ? `${s.pendingAssignments} job(s) waiting for your acceptance`
                : 'All scheduled visits for today'}
            </p>
          </div>
          <Link to="/service-boy/jobs" className="text-xs font-semibold text-brand-600 hover:underline">
            Manage all
          </Link>
        </div>

        {todaysJobs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No jobs scheduled for today. New assignments appear here automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todaysJobs.map((job) => {
              const action = getNextAction(job.status);
              return (
                <div
                  key={job._id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-brand-600">
                        {job.bookingCode}
                      </span>
                      <StatusBadge status={job.status} />
                      <span className="text-xs font-semibold text-slate-500">
                        {job.scheduledTime}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-navy">{job.serviceId?.name}</h3>
                    <p className="text-xs text-slate-600">
                      Customer: <strong>{job.customerId?.name}</strong> ({job.customerId?.phone}) •{' '}
                      <strong className="font-mono">{formatCurrency(job.price)}</strong>
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      {job.address?.fullAddress}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={buildMapsUrl(job.address)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-navy"
                    >
                      Open in Maps
                    </a>
                    {action && (
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: job._id, status: action.next })}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-sm ${action.cls}`}
                      >
                        {action.label}
                      </button>
                    )}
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
