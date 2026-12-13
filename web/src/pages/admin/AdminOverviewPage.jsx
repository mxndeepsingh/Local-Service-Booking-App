import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Clock,
  DollarSign,
  ArrowUpRight,
  HardHat,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../../api/client';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import BookingCharts from '../../components/BookingCharts';
import { StatGridSkeleton, TableSkeleton } from '../../components/SkeletonLoader';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminOverviewPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/analytics/admin')).data,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <StatGridSkeleton count={4} />
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
        <p className="text-sm font-semibold text-rose-600">Failed to load dashboard analytics.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const s = data?.summary || {};
  const recentBookings = data?.recentBookings || [];
  const pendingQueue = recentBookings.filter((b) =>
    ['pending', 'confirmed', 'rejected'].includes(b.status)
  );

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy tracking-tight">
            Operations Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live snapshot across bookings, technicians, and cash settlements
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <Link
            to="/admin/services"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy transition-colors"
          >
            Manage Services
          </Link>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-soft transition-colors"
          >
            Dispatch Queue
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Primary 4 KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          index={0}
          title="Total Revenue"
          value={formatCurrency(s.totalRevenue)}
          subtitle={`${s.completedBookings ?? 0} completed & paid`}
          icon={DollarSign}
          accent="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          index={1}
          title="Total Bookings"
          value={s.totalBookings ?? 0}
          subtitle={`${s.activeBookings ?? 0} active in field`}
          icon={CalendarCheck}
          accent="bg-blue-50 text-brand-600"
        />
        <StatCard
          index={2}
          title="Pending Dispatch"
          value={s.pendingBookings ?? 0}
          subtitle="Awaiting confirmation or pro"
          icon={Clock}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          index={3}
          title="Active Network"
          value={`${s.totalCustomers ?? 0} / ${s.totalServiceBoys ?? 0}`}
          subtitle="Customers / Verified Service Boys"
          icon={Users}
          accent="bg-slate-100 text-slate-700"
        />
      </div>

      {/* Secondary Compact Operational Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-medium text-slate-600">Completed Jobs</span>
          </div>
          <span className="font-mono text-sm font-bold text-navy">{s.completedBookings ?? 0}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HardHat className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-medium text-slate-600">Field Technicians</span>
          </div>
          <span className="font-mono text-sm font-bold text-navy">{s.totalServiceBoys ?? 0}</span>
        </div>
        <Link
          to="/admin/reviews"
          className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 flex items-center justify-between hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center gap-3">
            <AlertCircle
              className={`w-4 h-4 ${s.openComplaints > 0 ? 'text-rose-500' : 'text-slate-400'}`}
            />
            <span className="text-xs font-medium text-slate-600">Open Complaints</span>
          </div>
          <span
            className={`font-mono text-sm font-bold ${
              s.openComplaints > 0 ? 'text-rose-600' : 'text-navy'
            }`}
          >
            {s.openComplaints ?? 0}
          </span>
        </Link>
      </div>

      {/* Analytics Charts */}
      <BookingCharts
        dailyTrend={data?.dailyTrend || []}
        categoryBreakdown={data?.categoryBreakdown || []}
      />

      {/* Action Required + Recent Bookings */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Needs Dispatch Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-navy">Needs Dispatch</h2>
              <p className="text-xs text-slate-500">Bookings awaiting technician assignment</p>
            </div>
            <Link to="/admin/bookings" className="text-xs font-semibold text-brand-600 hover:underline">
              Open queue
            </Link>
          </div>

          {pendingQueue.length === 0 ? (
            <div className="flex-1 py-8 flex flex-col items-center justify-center text-center text-xs text-slate-400">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mb-2" />
              All incoming bookings have been assigned.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingQueue.slice(0, 4).map((b) => (
                <Link
                  key={b._id}
                  to="/admin/bookings"
                  className="block p-3 rounded-xl border border-slate-200/80 hover:border-brand-200 hover:bg-blue-50/30 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-600">
                      {b.bookingCode}
                    </span>
                    <StatusBadge status={b.status} showDot={false} />
                  </div>
                  <p className="text-xs font-semibold text-navy mt-1 truncate">
                    {b.serviceId?.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {b.customerId?.name} • {formatDate(b.scheduledDate)} ({b.scheduledTime})
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Bookings Table */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-navy">Recent Bookings</h2>
              <p className="text-xs text-slate-500">Synced live via Socket.IO</p>
            </div>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="responsive-table-wrap p-4 sm:p-0">
            <table className="responsive-table text-left text-sm">
              <caption className="sr-only">Recent service bookings</caption>
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">Booking</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Technician</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No bookings found yet
                    </td>
                  </tr>
                ) : (
                  recentBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/70 transition-colors">
                      <td data-label="Booking" className="py-3.5 px-6">
                        <span className="font-mono text-xs font-semibold text-navy">
                          {b.bookingCode}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatDate(b.scheduledDate)}
                        </p>
                      </td>
                      <td data-label="Customer" className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-navy">
                          {b.customerId?.name || 'Customer'}
                        </p>
                        <p className="text-[11px] text-slate-400">{b.customerId?.phone}</p>
                      </td>
                      <td data-label="Service" className="py-3.5 px-4 text-xs font-medium text-slate-700">
                        {b.serviceId?.name}
                      </td>
                      <td data-label="Technician" className="py-3.5 px-4 text-xs text-slate-600">
                        {b.serviceBoyId?.name || (
                          <span className="text-amber-600 font-medium">Unassigned</span>
                        )}
                      </td>
                      <td
                        data-label="Amount"
                        className="py-3.5 px-4 font-mono text-xs font-semibold text-navy tabular-nums"
                      >
                        {formatCurrency(b.price)}
                      </td>
                      <td data-label="Status" className="py-3.5 px-6">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
