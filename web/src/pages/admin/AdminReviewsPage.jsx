import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, AlertCircle, CheckCircle2, MessageSquareReply } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import Modal from '../../components/Modal';
import { useToast } from '../../components/ToastProvider';
import { formatDateTime } from '../../utils/formatters';

export default function AdminReviewsPage() {
  const [filter, setFilter] = useState('all'); // 'all' | 'complaints'
  const [respondingReview, setRespondingReview] = useState(null);
  const [responseText, setResponseText] = useState('');

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', filter],
    queryFn: async () => {
      const qs = filter === 'complaints' ? '?complaintsOnly=true' : '';
      return (await api.get(`/reviews${qs}`)).data;
    },
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, adminResponse }) =>
      api.put(`/reviews/${id}/respond`, { complaintStatus: 'resolved', adminResponse }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      setRespondingReview(null);
      setResponseText('');
      showToast({ title: 'Complaint resolved', type: 'success' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const reviews = data?.reviews || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Reviews & Complaints
          </h1>
          <p className="text-sm text-slate-500">
            Monitor service quality ratings and resolve customer complaints
          </p>
        </div>

        <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              filter === 'all' ? 'bg-brand-600 text-white' : 'text-slate-600'
            }`}
          >
            All Reviews
          </button>
          <button
            type="button"
            onClick={() => setFilter('complaints')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              filter === 'complaints' ? 'bg-rose-600 text-white' : 'text-slate-600'
            }`}
          >
            Complaints
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          No {filter === 'complaints' ? 'complaints' : 'reviews'} found.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <div
              key={r._id}
              className={`bg-white rounded-2xl border shadow-card p-5 space-y-3 ${
                r.isComplaint && r.complaintStatus === 'open'
                  ? 'border-rose-200'
                  : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-navy">{r.customerId?.name || 'Customer'}</p>
                  <p className="text-xs text-slate-500">
                    {r.serviceId?.name} • {r.bookingId?.bookingCode}
                    {r.serviceBoyId?.name ? ` • Tech: ${r.serviceBoyId.name}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-700">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {r.rating}.0
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {r.comment || 'No written feedback provided.'}
              </p>

              {r.isComplaint && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      r.complaintStatus === 'resolved' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {r.complaintStatus === 'resolved' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertCircle className="w-4 h-4" />
                    )}
                    Complaint {r.complaintStatus === 'resolved' ? 'Resolved' : 'Open'}
                  </span>

                  {r.complaintStatus === 'open' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRespondingReview(r);
                        setResponseText(r.adminResponse || '');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                    >
                      <MessageSquareReply className="w-3.5 h-3.5" />
                      Resolve
                    </button>
                  )}
                </div>
              )}

              {r.adminResponse && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong className="text-navy">Admin Response:</strong> {r.adminResponse}
                </div>
              )}

              <p className="text-[11px] text-slate-400">{formatDateTime(r.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(respondingReview)}
        onClose={() => setRespondingReview(null)}
        title="Resolve Customer Complaint"
        subtitle={`Booking ${respondingReview?.bookingId?.bookingCode || ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            respondMutation.mutate({
              id: respondingReview._id,
              adminResponse: responseText,
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="admin-resp" className="block text-xs font-semibold text-slate-700 mb-1">
              Resolution Note *
            </label>
            <textarea
              id="admin-resp"
              required
              rows={3}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Describe how the issue was addressed with the customer and technician..."
              className="w-full p-3 rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRespondingReview(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={respondMutation.isPending}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Mark Resolved
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
