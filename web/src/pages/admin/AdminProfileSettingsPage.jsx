import { useState } from 'react';
import { Shield, Save, Sliders } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ToastProvider';

export default function ProfileSettingsPage() {
  const { user, updateLocalUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState({
    autoConfirmBookings: false,
    cashOnCompletionEnabled: true,
    razorpayReadyMode: true,
    realtimeSoundAlerts: true,
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', { name, phone, bio });
      updateLocalUser(data.user);
      showToast({ title: 'Profile saved', type: 'success' });
    } catch (err) {
      showToast({ title: 'Update failed', message: getErrorMessage(err), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Profile & Settings</h1>
        <p className="text-sm text-slate-500">Manage account details and workspace preferences</p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-4"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="p-2.5 rounded-xl bg-blue-50 text-brand-600">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy">Account Profile</h2>
            <p className="text-xs text-slate-500 capitalize">
              Role: {user?.role?.replace('_', ' ')} • {user?.email}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="prof-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-700 mb-1">
            Bio / Notes
          </label>
          <textarea
            id="prof-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold shadow-soft"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {user?.role === 'admin' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy">Platform Configuration</h2>
              <p className="text-xs text-slate-500">Payment gateway & operational defaults</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            {[
              {
                key: 'cashOnCompletionEnabled',
                label: 'Cash on Service Completion (Active)',
                desc: 'Automatically marks payment as paid when job is completed',
              },
              {
                key: 'razorpayReadyMode',
                label: 'Razorpay Extensible Schema',
                desc: 'Booking model stores paymentMethod & paymentDetails for future online checkout',
              },
              {
                key: 'realtimeSoundAlerts',
                label: 'Real-Time Socket.IO Toast Alerts',
                desc: 'Show instant slide-in notifications for incoming bookings and status changes',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer"
              >
                <div>
                  <p className="font-semibold text-navy text-xs">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => {
                    setSettings((p) => ({ ...p, [item.key]: e.target.checked }));
                    showToast({ title: 'Setting updated', type: 'info' });
                  }}
                  className="w-4 h-4 accent-brand-600"
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
