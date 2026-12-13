import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, CheckCircle2, Briefcase, Power, Pencil, Eye } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../components/ToastProvider';
import { formatDate } from '../../utils/formatters';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  specializationText: '',
  bio: '',
};

export default function AdminServiceBoysPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBoy, setEditingBoy] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [inspectBoyId, setInspectBoyId] = useState(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['users', 'service_boy', 'all'],
    queryFn: async () => (await api.get('/users?role=service_boy')).data,
  });

  const { data: inspectData, isLoading: loadingInspect } = useQuery({
    queryKey: ['user-detail', inspectBoyId],
    enabled: Boolean(inspectBoyId),
    queryFn: async () => (await api.get(`/users/${inspectBoyId}`)).data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/users/service-boys', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      setModalOpen(false);
      showToast({ title: 'Service Boy Added', type: 'success' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.put(`/users/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setModalOpen(false);
      showToast({ title: 'Technician profile updated', type: 'success' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const serviceBoys = data?.users || [];

  const openAdd = () => {
    setEditingBoy(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (boy) => {
    setEditingBoy(boy);
    setForm({
      name: boy.name,
      email: boy.email,
      password: '',
      phone: boy.phone || '',
      specializationText: (boy.specialization || []).join(', '),
      bio: boy.bio || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const specialization = form.specializationText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingBoy) {
      updateMutation.mutate({
        id: editingBoy._id,
        payload: {
          name: form.name,
          phone: form.phone,
          specialization,
          bio: form.bio,
        },
      });
    } else {
      createMutation.mutate({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        specialization,
        bio: form.bio,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Service Boy Management
          </h1>
          <p className="text-sm text-slate-500">
            Onboard technicians, monitor completed jobs, ratings, and account status
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-soft self-start"
        >
          <Plus className="w-4 h-4" />
          Add Service Boy
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {serviceBoys.map((boy) => (
            <div
              key={boy._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={
                      boy.avatar ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(boy.name)}&background=2563EB&color=fff`
                    }
                    alt={boy.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-200"
                  />
                  <div>
                    <h3 className="text-base font-bold text-navy">{boy.name}</h3>
                    <p className="text-xs text-slate-500">{boy.email} • {boy.phone}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(boy.specialization || []).map((spec) => (
                        <span
                          key={spec}
                          className="px-2 py-0.5 rounded-md bg-blue-50 text-brand-700 text-[11px] font-semibold"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    boy.isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {boy.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-3 text-center">
                <div>
                  <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <Briefcase className="w-3 h-3 text-brand-600" />
                    Assigned
                  </p>
                  <p className="text-sm font-extrabold text-navy mt-0.5">
                    {boy.stats?.assignedCount ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Completed
                  </p>
                  <p className="text-sm font-extrabold text-navy mt-0.5">
                    {boy.stats?.completedCount ?? boy.completedJobs ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    Rating
                  </p>
                  <p className="text-sm font-extrabold text-navy mt-0.5">{boy.rating || 4.8}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectBoyId(boy._id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Jobs & Performance
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(boy)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateMutation.mutate({ id: boy._id, payload: { isActive: !boy.isActive } })
                  }
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                    boy.isActive
                      ? 'border-amber-200 bg-amber-50 text-amber-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {boy.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Service Boy Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBoy ? 'Edit Service Boy Profile' : 'Add New Service Boy'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="boy-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              id="boy-name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
            />
          </div>

          {!editingBoy && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="boy-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email *
                </label>
                <input
                  id="boy-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label htmlFor="boy-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  id="boy-pass"
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="boy-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number *
            </label>
            <input
              id="boy-phone"
              required
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label htmlFor="boy-spec" className="block text-xs font-semibold text-slate-700 mb-1">
              Specializations (comma-separated)
            </label>
            <input
              id="boy-spec"
              value={form.specializationText}
              onChange={(e) => setForm((p) => ({ ...p, specializationText: e.target.value }))}
              placeholder="Electrician, AC Repair"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label htmlFor="boy-bio" className="block text-xs font-semibold text-slate-700 mb-1">
              Short Bio / Experience
            </label>
            <textarea
              id="boy-bio"
              rows={2}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              className="w-full p-3 rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
            >
              Save Technician
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspect Jobs Modal */}
      <Modal
        open={Boolean(inspectBoyId)}
        onClose={() => setInspectBoyId(null)}
        title={inspectData?.user?.name || 'Technician Details'}
        subtitle="Assigned bookings and job history"
        maxWidth="max-w-2xl"
      >
        {loadingInspect ? (
          <p className="text-sm text-slate-400 py-8 text-center">Loading jobs...</p>
        ) : (
          <div className="space-y-3">
            {(inspectData?.bookings || []).length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">No jobs assigned yet.</p>
            ) : (
              (inspectData?.bookings || []).map((b) => (
                <div
                  key={b._id}
                  className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold text-navy">
                      {b.bookingCode} — {b.serviceId?.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {b.customerId?.name} • {formatDate(b.scheduledDate)} ({b.scheduledTime})
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
