import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  FolderKanban,
  Clock,
  Star,
  Power,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import Modal from '../../components/Modal';
import { useToast } from '../../components/ToastProvider';
import { formatCurrency } from '../../utils/formatters';

const EMPTY_SERVICE = {
  name: '',
  categoryId: '',
  description: '',
  price: '',
  durationMinutes: 60,
  image: '',
  featuresText: '',
  isActive: true,
  isPopular: false,
  isRecommended: false,
};

const EMPTY_CATEGORY = {
  name: '',
  description: '',
  icon: 'wrench',
  color: '#2563EB',
  isActive: true,
};

export default function AdminServicesPage() {
  const [tab, setTab] = useState('services');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data,
  });

  const { data: servicesData, isLoading } = useQuery({
    queryKey: ['services', selectedCategory],
    queryFn: async () => {
      const params = selectedCategory !== 'all' ? `?categoryId=${selectedCategory}` : '';
      return (await api.get(`/services${params}`)).data;
    },
  });

  const categories = categoriesData?.categories || [];
  const services = servicesData?.services || [];

  const saveServiceMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingService) {
        return api.put(`/services/${editingService._id}`, payload);
      }
      return api.post('/services', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      setServiceModalOpen(false);
      showToast({
        title: editingService ? 'Service updated' : 'Service added',
        message: 'Catalog changes are now live for customers.',
        type: 'success',
      });
    },
    onError: (err) => {
      showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' });
    },
  });

  const toggleServiceMutation = useMutation({
    mutationFn: ({ id, isActive }) => api.put(`/services/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      showToast({ title: 'Service visibility updated', type: 'success' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const deleteServiceMutation = useMutation({
    mutationFn: (id) => api.delete(`/services/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      showToast({ title: 'Service deleted', type: 'info' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const saveCategoryMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingCat) return api.put(`/categories/${editingCat._id}`, payload);
      return api.post('/categories', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setCatModalOpen(false);
      showToast({ title: 'Category saved', type: 'success' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      showToast({ title: 'Category deleted', type: 'info' });
    },
    onError: (err) => showToast({ title: 'Error', message: getErrorMessage(err), type: 'error' }),
  });

  const openNewService = () => {
    setEditingService(null);
    setServiceForm({ ...EMPTY_SERVICE, categoryId: categories[0]?._id || '' });
    setServiceModalOpen(true);
  };

  const openEditService = (svc) => {
    setEditingService(svc);
    setServiceForm({
      name: svc.name,
      categoryId: svc.categoryId?._id || svc.categoryId || '',
      description: svc.description,
      price: svc.price,
      durationMinutes: svc.durationMinutes,
      image: svc.image || '',
      featuresText: (svc.features || []).join(', '),
      isActive: svc.isActive,
      isPopular: Boolean(svc.isPopular),
      isRecommended: Boolean(svc.isRecommended),
    });
    setServiceModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const { data } = await api.post('/services/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setServiceForm((prev) => ({ ...prev, image: data.imageUrl }));
      showToast({ title: 'Image uploaded', type: 'success' });
    } catch (err) {
      showToast({ title: 'Upload failed', message: getErrorMessage(err), type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleServiceSubmit = (e) => {
    e.preventDefault();
    const features = serviceForm.featuresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    saveServiceMutation.mutate({
      name: serviceForm.name,
      categoryId: serviceForm.categoryId,
      description: serviceForm.description,
      price: Number(serviceForm.price),
      durationMinutes: Number(serviceForm.durationMinutes),
      image: serviceForm.image,
      features,
      isActive: serviceForm.isActive,
      isPopular: serviceForm.isPopular,
      isRecommended: serviceForm.isRecommended,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Services & Categories
          </h1>
          <p className="text-sm text-slate-500">
            Manage catalog pricing, service images, durations, and availability
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingCat(null);
              setCatForm(EMPTY_CATEGORY);
              setCatModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy text-sm font-semibold transition-colors"
          >
            <FolderKanban className="w-4 h-4 text-brand-600" />
            Add Category
          </button>
          <button
            type="button"
            onClick={openNewService}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-soft transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Service
          </button>
        </div>
      </div>

      {/* Tabs + Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('services')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              tab === 'services'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Services ({services.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('categories')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              tab === 'categories'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        {tab === 'services' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-blue-50 text-brand-600 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  selectedCategory === cat._id
                    ? 'bg-blue-50 text-brand-600 border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'services' ? (
        isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            No services found in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {services.map((svc, idx) => (
              <motion.div
                key={svc._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden flex flex-col"
              >
                <div className="relative h-44 bg-slate-100">
                  <img
                    src={
                      svc.image ||
                      'https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?w=800&q=80'
                    }
                    alt={svc.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[11px] font-semibold text-navy shadow-sm">
                      {svc.categoryId?.name || 'Service'}
                    </span>
                    {svc.isPopular && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold">
                        Popular
                      </span>
                    )}
                  </div>
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      svc.isActive
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-700 text-white'
                    }`}
                  >
                    {svc.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-navy leading-snug">{svc.name}</h3>
                    <span className="text-base font-extrabold text-brand-600 shrink-0">
                      {formatCurrency(svc.price)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 flex-1">
                    {svc.description}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {svc.durationMinutes} mins
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {svc.rating} ({svc.reviewCount})
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => openEditService(svc)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toggleServiceMutation.mutate({ id: svc._id, isActive: !svc.isActive })
                      }
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                        svc.isActive
                          ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {svc.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${svc.name}"?`)) {
                          deleteServiceMutation.mutate(svc._id);
                        }
                      }}
                      aria-label={`Delete ${svc.name}`}
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: cat.color || '#2563EB' }}
                  >
                    {cat.name}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">#{cat.slug}</span>
                </div>
                <p className="text-xs text-slate-600 mt-3">{cat.description || 'No description'}</p>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCat(cat);
                    setCatForm({
                      name: cat.name,
                      description: cat.description,
                      icon: cat.icon,
                      color: cat.color,
                      isActive: cat.isActive,
                    });
                    setCatModalOpen(true);
                  }}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy hover:bg-slate-50"
                >
                  Edit Category
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete category "${cat.name}"?`)) {
                      deleteCategoryMutation.mutate(cat._id);
                    }
                  }}
                  className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Service Modal */}
      <Modal
        open={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        title={editingService ? 'Edit Service' : 'Add New Service'}
        subtitle="Configure pricing, estimated duration, and service media"
      >
        <form onSubmit={handleServiceSubmit} className="space-y-4">
          <div>
            <label htmlFor="svc-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Service Name *
            </label>
            <input
              id="svc-name"
              required
              value={serviceForm.name}
              onChange={(e) => setServiceForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
              placeholder="e.g., Split AC Jet-Pump Deep Service"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="svc-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                id="svc-cat"
                required
                value={serviceForm.categoryId}
                onChange={(e) => setServiceForm((p) => ({ ...p, categoryId: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="svc-price" className="block text-xs font-semibold text-slate-700 mb-1">
                Price (USD) *
              </label>
              <input
                id="svc-price"
                type="number"
                min="0"
                required
                value={serviceForm.price}
                onChange={(e) => setServiceForm((p) => ({ ...p, price: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label htmlFor="svc-dur" className="block text-xs font-semibold text-slate-700 mb-1">
                Duration (mins) *
              </label>
              <input
                id="svc-dur"
                type="number"
                min="15"
                required
                value={serviceForm.durationMinutes}
                onChange={(e) => setServiceForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label htmlFor="svc-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Description *
            </label>
            <textarea
              id="svc-desc"
              rows={3}
              required
              minLength={10}
              value={serviceForm.description}
              onChange={(e) => setServiceForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full p-3 rounded-xl border border-slate-200"
              placeholder="Describe what is included in this service..."
            />
          </div>

          <div>
            <label htmlFor="svc-img" className="block text-xs font-semibold text-slate-700 mb-1">
              Service Image (Upload or URL)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="svc-img"
                value={serviceForm.image}
                onChange={(e) => setServiceForm((p) => ({ ...p, image: e.target.value }))}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200"
                placeholder="https://... or upload image"
              />
              <label className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold cursor-pointer">
                <Upload className="w-4 h-4 text-brand-600" />
                {uploadingImage ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="svc-feat" className="block text-xs font-semibold text-slate-700 mb-1">
              Included Highlights (comma-separated)
            </label>
            <input
              id="svc-feat"
              value={serviceForm.featuresText}
              onChange={(e) => setServiceForm((p) => ({ ...p, featuresText: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
              placeholder="30-day warranty, Eco-safe spray, Free inspection"
            />
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={serviceForm.isActive}
                onChange={(e) => setServiceForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="w-4 h-4 accent-brand-600"
              />
              Active & visible
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={serviceForm.isPopular}
                onChange={(e) => setServiceForm((p) => ({ ...p, isPopular: e.target.checked }))}
                className="w-4 h-4 accent-brand-600"
              />
              Mark as Popular
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={serviceForm.isRecommended}
                onChange={(e) =>
                  setServiceForm((p) => ({ ...p, isRecommended: e.target.checked }))
                }
                className="w-4 h-4 accent-brand-600"
              />
              Recommended
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setServiceModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveServiceMutation.isPending}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-soft disabled:opacity-60"
            >
              {saveServiceMutation.isPending ? 'Saving...' : 'Save Service'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveCategoryMutation.mutate(catForm);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Category Name *
            </label>
            <input
              id="cat-name"
              required
              value={catForm.name}
              onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label htmlFor="cat-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="cat-desc"
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full p-3 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label htmlFor="cat-color" className="block text-xs font-semibold text-slate-700 mb-1">
              Accent Color
            </label>
            <input
              id="cat-color"
              type="color"
              value={catForm.color}
              onChange={(e) => setCatForm((p) => ({ ...p, color: e.target.value }))}
              className="w-16 h-10 rounded-lg border border-slate-200 cursor-pointer"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveCategoryMutation.isPending}
              className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold"
            >
              {saveCategoryMutation.isPending ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
