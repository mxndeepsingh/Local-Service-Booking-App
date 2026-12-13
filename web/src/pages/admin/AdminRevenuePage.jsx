import { useQuery } from '@tanstack/react-query';
import { DollarSign, CheckCircle2, Wallet, TrendingUp } from 'lucide-react';
import api from '../../api/client';
import StatCard from '../../components/StatCard';
import BookingCharts from '../../components/BookingCharts';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminRevenuePage() {
  const { data: analyticsData } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/analytics/admin')).data,
  });

  const { data: bookingsData } = useQuery({
    queryKey: ['bookings', 'completed-revenue'],
    queryFn: async () => (await api.get('/bookings?status=completed&limit=50')).data,
  });

  const completed = bookingsData?.bookings || [];
  const summary = analyticsData?.summary || {};
  const avgOrder =
    completed.length > 0
      ? completed.reduce((acc, b) => acc + b.price, 0) / completed.length
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Revenue Reports</h1>
        <p className="text-sm text-slate-500">
          Cash-on-completion ledger and category revenue breakdown (Razorpay-ready schema)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          index={0}
          title="Total Revenue"
          value={formatCurrency(summary.totalRevenue)}
          subtitle="All completed bookings"
          icon={DollarSign}
          accent="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          index={1}
          title="Paid Jobs"
          value={summary.completedBookings ?? 0}
          subtitle="Cash on service completion"
          icon={CheckCircle2}
          accent="bg-blue-50 text-brand-600"
        />
        <StatCard
          index={2}
          title="Avg. Ticket Value"
          value={formatCurrency(avgOrder)}
          subtitle="Per completed service"
          icon={TrendingUp}
          accent="bg-indigo-50 text-indigo-600"
        />
      </div>

      <BookingCharts
        dailyTrend={analyticsData?.dailyTrend || []}
        categoryBreakdown={analyticsData?.categoryBreakdown || []}
      />

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-navy">Completed Payment Ledger</h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Wallet className="w-4 h-4 text-brand-600" />
            Cash on Completion
          </span>
        </div>

        <div className="responsive-table-wrap p-4 sm:p-0">
          <table className="responsive-table text-left text-sm">
            <caption className="sr-only">Completed bookings revenue ledger</caption>
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Booking ID</th>
                <th className="py-3.5 px-4">Service</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Technician</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-6 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {completed.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No completed payments yet.
                  </td>
                </tr>
              ) : (
                completed.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td data-label="Booking ID" className="py-3.5 px-6 font-bold text-navy">
                      {b.bookingCode}
                    </td>
                    <td data-label="Service" className="py-3.5 px-4 text-slate-700 font-medium">
                      {b.serviceId?.name}
                    </td>
                    <td data-label="Customer" className="py-3.5 px-4 text-slate-600">
                      {b.customerId?.name}
                    </td>
                    <td data-label="Technician" className="py-3.5 px-4 text-slate-600">
                      {b.serviceBoyId?.name || 'Admin'}
                    </td>
                    <td data-label="Date" className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDate(b.completedAt || b.scheduledDate)}
                    </td>
                    <td data-label="Method" className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold capitalize">
                        {b.paymentMethod} • {b.paymentStatus}
                      </span>
                    </td>
                    <td data-label="Amount" className="py-3.5 px-6 text-right font-extrabold text-navy">
                      {formatCurrency(b.price)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
