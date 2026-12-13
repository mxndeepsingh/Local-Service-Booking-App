import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Calendar,
  Phone,
  User,
  Check,
  X,
  Navigation,
  Play,
  CheckCircle2,
  ExternalLink,
  FileText,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import BookingTimeline from '../../components/BookingTimeline';
import Modal from '../../components/Modal';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { useToast } from '../../components/ToastProvider';
import { formatCurrency, formatDate, buildMapsUrl } from '../../utils/formatters';

const JOB_TABS = [
  { key: 'all', label: 'All Jobs' },
  { key: 'assigned', label: 'Pending Acceptance' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_the_way,in_progress', label: 'Active' },
  { key: 'completed', label: 'Previous / Completed' },
];

export default function ServiceBoyJobsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [detailJob, setDetailJob] = useState(null);
  const [rejectJob, setRejectJob] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['bookings', 'service_boy', statusFilter],
    queryFn: async () => {
      const qs = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      return (await api.get(`/bookings${qs}`)).data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }) => api.put(`/bookings/${id}/status`, { status, reason }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['service-boy-analytics'] });
      setRejectJob(null);
      setRejectReason('');
      if (detailJob?._id === res.data.booking._id) {
        setDetailJob(res.data.booking);
      }
      showToast({ title: 'Job Status Updated', message: res.data.message, type: 'success' });
    },
    onError: (err) => showToast({ title: 'Action failed', message: getErrorMessage(err), type: 'error' }),
  });

  const jobs = data?.bookings || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Assigned Jobs</h1>
        <p className="text-sm text-slate-500">
          Accept assignments, navigate to customer locations, and update live job progress
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto bg-white p-2.5 rounded-2xl border border-slate-200/80">
        {JOB_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatusFilter(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              statusFilter === t.key
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          No jobs found in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-brand-600">
                        {job.bookingCode}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>
                    <h3 className="text-base font-bold text-navy mt-1.5">{job.serviceId?.name}</h3>
                  </div>
                  <span className="text-lg font-extrabold text-navy">
                    {formatCurrency(job.price)}
                  </span>
                </div>

                <div className="bg-slate-50 rounded-xl p-3.5 space-y-2 text-xs text-slate-600 border border-slate-200/60">
                  <p className="flex items-center gap-2 font-semibold text-navy">
                    <User className="w-3.5 h-3.5 text-brand-600" />
                    {job.customerId?.name} • {job.customerId?.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatDate(job.scheduledDate)} at {job.scheduledTime}
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-brand-600 mt-0.5 shrink-0" />
                    <span>{job.address?.fullAddress}</span>
                  </p>
                  {job.instructions && (
                    <p className="flex items-start gap-2 text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200/70">
                      <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{job.instructions}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailJob(job)}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy"
                  >
                    Customer Details
                  </button>
                  <a
                    href={buildMapsUrl(job.address)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-brand-600"
                  >
                    Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  {job.status === 'assigned' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectJob(job);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => statusMutation.mutate({ id: job._id, status: 'accepted' })}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                    </>
                  )}

                  {job.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: job._id, status: 'on_the_way' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      On The Way
                    </button>
                  )}

                  {job.status === 'on_the_way' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: job._id, status: 'in_progress' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Work Started
                    </button>
                  )}

                  {job.status === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: job._id, status: 'completed' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Customer & Job Details Modal */}
      <Modal
        open={Boolean(detailJob)}
        onClose={() => setDetailJob(null)}
        title={`Job ${detailJob?.bookingCode || ''}`}
        subtitle={detailJob?.serviceId?.name}
        maxWidth="max-w-xl"
      >
        {detailJob && (
          <div className="space-y-4">
            <BookingTimeline status={detailJob.status} />

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs">
              <p className="text-sm font-bold text-navy">{detailJob.customerId?.name}</p>
              <p className="text-slate-600 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-brand-600" />
                <a href={`tel:${detailJob.customerId?.phone}`} className="underline">
                  {detailJob.customerId?.phone || 'No phone provided'}
                </a>
              </p>
              <p className="text-slate-600 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-600 mt-0.5 shrink-0" />
                {detailJob.address?.fullAddress}
              </p>
              {detailJob.instructions && (
                <p className="pt-2 border-t border-slate-200/70 text-slate-700">
                  <strong>Instructions:</strong> {detailJob.instructions}
                </p>
              )}
            </div>

            <div className="flex justify-between items-center pt-2">
              <span className="text-xs font-semibold text-slate-500">
                Collect Cash on Completion:{' '}
                <strong className="text-navy text-sm">{formatCurrency(detailJob.price)}</strong>
              </span>
              <a
                href={buildMapsUrl(detailJob.address)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
              >
                Navigate in Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectJob)}
        onClose={() => setRejectJob(null)}
        title={`Reject Assignment ${rejectJob?.bookingCode || ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            statusMutation.mutate({
              id: rejectJob._id,
              status: 'rejected',
              reason: rejectReason || 'Schedule conflict',
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="rej-reason" className="block text-xs font-semibold text-slate-700 mb-1">
              Reason for rejection *
            </label>
            <textarea
              id="rej-reason"
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Currently occupied on another extended repair job"
              className="w-full p-3 rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRejectJob(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={statusMutation.isPending}
              className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
