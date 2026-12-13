import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Eye, Mail, Phone } from 'lucide-react';
import api from '../../api/client';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['users', 'customer', search],
    queryFn: async () => {
      const params = new URLSearchParams({ role: 'customer' });
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/users?${params.toString()}`)).data;
    },
  });

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ['user-detail', selectedCustomerId],
    enabled: Boolean(selectedCustomerId),
    queryFn: async () => (await api.get(`/users/${selectedCustomerId}`)).data,
  });

  const customers = data?.users || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Customer Management</h1>
        <p className="text-sm text-slate-500">
          Search registered customers, view profiles, and inspect booking history
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4">
        <search>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search customers"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, email, or phone..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </search>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="responsive-table-wrap p-4 sm:p-0">
            <table className="responsive-table text-left text-sm">
              <caption className="sr-only">ServiceHub customers directory</caption>
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Total Bookings</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-6 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                      <td data-label="Customer" className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              c.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=2563EB&color=fff`
                            }
                            alt={c.name}
                            className="w-9 h-9 rounded-full object-cover border border-slate-200"
                          />
                          <span className="font-bold text-navy">{c.name}</span>
                        </div>
                      </td>
                      <td data-label="Contact" className="py-3.5 px-4 text-xs text-slate-600">
                        <p className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                        </p>
                        <p className="flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" /> {c.phone || '—'}
                        </p>
                      </td>
                      <td data-label="Bookings" className="py-3.5 px-4 font-semibold text-navy">
                        {c.stats?.totalBookings ?? 0}
                      </td>
                      <td data-label="Total Spent" className="py-3.5 px-4 font-bold text-emerald-600">
                        {formatCurrency(c.stats?.totalSpent ?? 0)}
                      </td>
                      <td data-label="Joined" className="py-3.5 px-4 text-xs text-slate-500">
                        {formatDate(c.createdAt)}
                      </td>
                      <td data-label="Profile" className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomerId(c._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-navy"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View History
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selectedCustomerId)}
        onClose={() => setSelectedCustomerId(null)}
        title={detailData?.user?.name || 'Customer Profile'}
        subtitle={detailData?.user?.email}
        maxWidth="max-w-2xl"
      >
        {loadingDetail ? (
          <p className="text-sm text-slate-400 py-8 text-center">Loading customer history...</p>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-xs flex flex-wrap gap-4">
              <span>
                <strong>Phone:</strong> {detailData?.user?.phone || '—'}
              </span>
              <span>
                <strong>Member Since:</strong> {formatDate(detailData?.user?.createdAt)}
              </span>
            </div>

            <h3 className="text-xs font-bold uppercase text-slate-500">Booking History</h3>
            {(detailData?.bookings || []).length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No bookings placed yet.</p>
            ) : (
              <div className="space-y-2.5">
                {detailData.bookings.map((b) => (
                  <div
                    key={b._id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-navy">
                        {b.bookingCode} — {b.serviceId?.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDate(b.scheduledDate)} • {b.scheduledTime} • {formatCurrency(b.price)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
