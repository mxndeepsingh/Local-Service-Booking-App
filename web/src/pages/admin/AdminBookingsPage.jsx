import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  UserPlus,
  CheckCircle,
  XCircle,
  Eye,
  MapPin,
  Calendar,
  FileText,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import BookingTimeline from '../../components/BookingTimeline';
import Modal from '../../components/Modal';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { useToast } from '../../components/ToastProvider';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_the_way', label: 'On The Way' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected', label: 'Rejected' },
];

export default function AdminBookingsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [assignModalBooking, setAssignModalBooking] = useState(null);
  const [selectedBoyId, setSelectedBoyId] = useState('');

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['bookings', 'admin', statusFilter, search, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        status: statusFilter,
      });
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/bookings?${params.toString()}`)).data;
    },
  });

  const { data: boysData } = useQuery({
    queryKey: ['users', 'service_boy'],
    queryFn: async () => (await api.get('/users?role=service_boy&isActive=true')).data,
  });

  const assignMutation = useMutation({
    mutationFn: ({ bookingId, serviceBoyId }) =>
      api.put(`/bookings/${bookingId}/assign`, { serviceBoyId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      setAssignModalBooking(null);
      if (selectedBooking?._id === res.data.booking._id) {
        setSelectedBooking(res.data.booking);
      }
      showToast({
        title: 'Technician Assigned',
        message: res.data.message,
        type: 'success',
      });
    },
    onError: (err) => showToast({ title: 'Assignment failed', message: getErrorMessage(err), type: 'error' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ bookingId, status, reason }) =>
      api.put(`/bookings/${bookingId}/status`, { status, reason }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      if (selectedBooking?._id === res.data.booking._id) {
        setSelectedBooking(res.data.booking);
      }
      showToast({
        title: 'Status Updated',
        message: res.data.message,
        type: 'success',
      });
    },
    onError: (err) => showToast({ title: 'Update failed', message: getErrorMessage(err), type: 'error' }),
  });

  const bookings = bookingsData?.bookings || [];
  const pagination = bookingsData?.pagination || { page: 1, pages: 1, total: 0 };
  const serviceBoys = boysData?.users || [];

  const openAssignModal = (booking) => {
    setAssignModalBooking(booking);
    setSelectedBoyId(booking.serviceBoyId?._id || serviceBoys[0]?._id || '');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Booking Management</h1>
        <p className="text-sm text-slate-500">
          Confirm requests, assign verified service boys, and track live progress
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 space-y-3">
        <search>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search bookings"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by booking ID, customer name, service, or address..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </form>
        </search>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => {
                setStatusFilter(f.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === f.key
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="responsive-table-wrap p-4 sm:p-0">
            <table className="responsive-table text-left text-sm">
              <caption className="sr-only">All ServiceHub bookings</caption>
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Booking</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Service</th>
                  <th className="py-3.5 px-4">Schedule</th>
                  <th className="py-3.5 px-4">Service Boy</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No bookings match the selected filters.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => {
                    const canAssign = ['pending', 'confirmed', 'assigned', 'rejected'].includes(
                      b.status
                    );
                    const canConfirm = b.status === 'pending';
                    const canCancel = ['pending', 'confirmed', 'assigned', 'accepted'].includes(
                      b.status
                    );
                    return (
                      <tr key={b._id} className="hover:bg-slate-50/70 transition-colors">
                        <td data-label="Booking" className="py-3.5 px-5">
                          <p className="font-bold text-navy">{b.bookingCode}</p>
                          <p className="text-xs font-semibold text-brand-600">
                            {formatCurrency(b.price)} • {b.paymentStatus}
                          </p>
                        </td>
                        <td data-label="Customer" className="py-3.5 px-4">
                          <p className="font-medium text-navy">{b.customerId?.name}</p>
                          <p className="text-xs text-slate-400">{b.customerId?.phone}</p>
                        </td>
                        <td data-label="Service" className="py-3.5 px-4 font-medium text-slate-700">
                          {b.serviceId?.name}
                        </td>
                        <td data-label="Schedule" className="py-3.5 px-4 text-xs text-slate-600">
                          {formatDate(b.scheduledDate)}
                          <br />
                          {b.scheduledTime}
                        </td>
                        <td data-label="Service Boy" className="py-3.5 px-4">
                          {b.serviceBoyId ? (
                            <div>
                              <p className="text-xs font-semibold text-navy">
                                {b.serviceBoyId.name}
                              </p>
                              <p className="text-[11px] text-slate-400">{b.serviceBoyId.phone}</p>
                            </div>
                          ) : (
                            <span className="text-xs italic text-amber-600">Not assigned</span>
                          )}
                        </td>
                        <td data-label="Status" className="py-3.5 px-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td data-label="Actions" className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              title="View details"
                              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canConfirm && (
                              <button
                                type="button"
                                onClick={() =>
                                  statusMutation.mutate({ bookingId: b._id, status: 'confirmed' })
                                }
                                title="Confirm booking"
                                className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-brand-600 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                Confirm
                              </button>
                            )}
                            {canAssign && (
                              <button
                                type="button"
                                onClick={() => openAssignModal(b)}
                                className="px-2.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                {b.serviceBoyId ? 'Reassign' : 'Assign'}
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Cancel booking ${b.bookingCode}?`)) {
                                    statusMutation.mutate({
                                      bookingId: b._id,
                                      status: 'cancelled',
                                      reason: 'Cancelled by Admin',
                                    });
                                  }
                                }}
                                title="Cancel booking"
                                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.pages} ({pagination.total} bookings)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assign Service Boy Modal */}
      <Modal
        open={Boolean(assignModalBooking)}
        onClose={() => setAssignModalBooking(null)}
        title={`Assign Technician — ${assignModalBooking?.bookingCode || ''}`}
        subtitle={assignModalBooking?.serviceId?.name}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!selectedBoyId) return;
            assignMutation.mutate({
              bookingId: assignModalBooking._id,
              serviceBoyId: selectedBoyId,
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="select-boy" className="block text-xs font-semibold text-slate-700 mb-2">
              Select Available Service Boy
            </label>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {serviceBoys.map((boy) => (
                <label
                  key={boy._id}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                    selectedBoyId === boy._id
                      ? 'border-brand-600 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="serviceBoyId"
                      value={boy._id}
                      checked={selectedBoyId === boy._id}
                      onChange={() => setSelectedBoyId(boy._id)}
                      className="accent-brand-600"
                    />
                    <div>
                      <p className="text-sm font-bold text-navy">{boy.name}</p>
                      <p className="text-xs text-slate-500">
                        {(boy.specialization || []).join(', ') || 'General'} • ★ {boy.rating}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {boy.stats?.activeCount || 0} active
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAssignModalBooking(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedBoyId || assignMutation.isPending}
              className="px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold disabled:opacity-50"
            >
              {assignMutation.isPending ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Booking Details Modal */}
      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Booking ${selectedBooking?.bookingCode || ''}`}
        subtitle={selectedBooking?.serviceId?.name}
        maxWidth="max-w-2xl"
      >
        {selectedBooking && (
          <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <StatusBadge status={selectedBooking.status} />
              <span className="text-sm font-bold text-navy">
                {formatCurrency(selectedBooking.price)} • Cash ({selectedBooking.paymentStatus})
              </span>
            </div>

            <BookingTimeline status={selectedBooking.status} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/70 text-xs">
              <div className="space-y-1.5">
                <p className="font-bold text-slate-500 uppercase">Customer</p>
                <p className="text-sm font-bold text-navy">{selectedBooking.customerId?.name}</p>
                <p className="text-slate-600">{selectedBooking.customerId?.email}</p>
                <p className="text-slate-600">{selectedBooking.customerId?.phone}</p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-slate-500 uppercase">Service Boy</p>
                {selectedBooking.serviceBoyId ? (
                  <>
                    <p className="text-sm font-bold text-navy">
                      {selectedBooking.serviceBoyId.name}
                    </p>
                    <p className="text-slate-600">{selectedBooking.serviceBoyId.phone}</p>
                  </>
                ) : (
                  <p className="text-amber-600 font-semibold">Not yet assigned</p>
                )}
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-200/70 space-y-1">
                <p className="font-semibold text-navy flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand-600" />
                  {formatDate(selectedBooking.scheduledDate)} at {selectedBooking.scheduledTime}
                </p>
                <p className="text-slate-600 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-600 mt-0.5 shrink-0" />
                  {selectedBooking.address?.fullAddress}
                </p>
                {selectedBooking.instructions && (
                  <p className="text-slate-600 flex items-start gap-1.5 pt-1">
                    <FileText className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <span>Instructions: {selectedBooking.instructions}</span>
                  </p>
                )}
              </div>
            </div>

            {['pending', 'confirmed', 'rejected'].includes(selectedBooking.status) && (
              <div className="flex flex-wrap gap-2 justify-end">
                {selectedBooking.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() =>
                      statusMutation.mutate({
                        bookingId: selectedBooking._id,
                        status: 'rejected',
                        reason: 'Rejected by Admin',
                      })
                    }
                    className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold"
                  >
                    Reject Booking
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedBooking;
                    setSelectedBooking(null);
                    openAssignModal(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                >
                  Assign Service Boy
                </button>
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">Audit Trail</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {(selectedBooking.statusHistory || []).map((h, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                  >
                    <span className="font-medium text-navy">
                      <span className="capitalize">{h.status.replace(/_/g, ' ')}</span> — {h.note}
                    </span>
                    <span className="text-slate-400">{formatDateTime(h.timestamp)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
