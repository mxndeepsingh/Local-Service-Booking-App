import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wrench,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  HardHat,
  CheckCircle2,
  Radio,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';

const DEMO_WORKERS = [
  {
    name: 'Rohit Sharma',
    roleLabel: 'Electrician & Appliance Repair',
    email: 'rohit.tech@servicehub.com',
  },
  {
    name: 'Amit Verma',
    roleLabel: 'Plumbing & Carpenter',
    email: 'amit.plumber@servicehub.com',
  },
  {
    name: 'Vikram Patel',
    roleLabel: 'AC & Appliance Repair',
    email: 'vikram.ac@servicehub.com',
  },
  {
    name: 'Suresh Kumar',
    roleLabel: 'Home Cleaning & Painting',
    email: 'suresh.clean@servicehub.com',
  },
];

export default function LoginPage() {
  const [email, setEmail] = useState('admin@servicehub.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activePreset, setActivePreset] = useState('admin');
  const [selectedWorkerEmail, setSelectedWorkerEmail] = useState(DEMO_WORKERS[0].email);

  const { login } = useAuth();
  const navigate = useNavigate();

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(loginEmail, loginPassword);
      navigate(user.role === 'admin' ? '/admin' : '/service-boy', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const selectAdminPreset = () => {
    setActivePreset('admin');
    setEmail('admin@servicehub.com');
    setPassword('Admin@123');
    setError('');
  };

  const selectWorkerPreset = (workerEmail = selectedWorkerEmail) => {
    setActivePreset('boy');
    setSelectedWorkerEmail(workerEmail);
    setEmail(workerEmail);
    setPassword('Worker@123');
    setError('');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC]">
      {/* Left Editorial Brand Column */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#0F172A] text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'radial-gradient(#94A3B8 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">ServiceHub</span>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-medium text-blue-200">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            Real-time Dispatch &amp; Field Operations
          </div>
          <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
            One platform connecting customers, dispatchers, and field pros.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Assign technicians in seconds, monitor live service progress without refreshes, and
            track cash-on-completion payouts in one unified workspace.
          </p>

          <div className="space-y-3 pt-2">
            {[
              'Instant Socket.IO updates across mobile & web',
              'Strict role-based dispatch and status validation',
              '7 local home service categories ready out of the box',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          ServiceHub Operations Suite • Admin &amp; Technician Portal
        </p>
      </div>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-7 flex items-center justify-center p-5 sm:p-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-[440px] bg-white rounded-2xl border border-slate-200/90 shadow-card p-6 sm:p-8"
        >
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <span className="font-display text-lg font-bold text-navy">ServiceHub</span>
          </div>

          <h1 className="font-display text-2xl font-bold text-navy tracking-tight">Sign in</h1>
          <p className="text-sm text-slate-500 mt-1">
            Access your Admin or Service Boy workspace
          </p>

          {/* Segmented Demo Account Switcher */}
          <div className="mt-6 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={selectAdminPreset}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  activePreset === 'admin'
                    ? 'bg-white text-navy shadow-sm'
                    : 'text-slate-600 hover:text-navy'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                Admin
              </button>
              <button
                type="button"
                onClick={() => selectWorkerPreset()}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  activePreset === 'boy'
                    ? 'bg-white text-navy shadow-sm'
                    : 'text-slate-600 hover:text-navy'
                }`}
              >
                <HardHat className="w-3.5 h-3.5 text-emerald-600" />
                Service Boy
              </button>
            </div>

            {/* Demo Worker Dropdown Selector — shown only when Service Boy is selected */}
            <AnimatePresence initial={false}>
              {activePreset === 'boy' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <label
                      htmlFor="demo-worker-select"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Select Demo Worker (Service Boy)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <select
                          id="demo-worker-select"
                          value={selectedWorkerEmail}
                          onChange={(e) => selectWorkerPreset(e.target.value)}
                          className="w-full appearance-none min-h-[40px] pl-3 pr-8 rounded-lg border border-slate-200 bg-white text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                        >
                          {DEMO_WORKERS.map((w) => (
                            <option key={w.email} value={w.email}>
                              {w.name} — {w.roleLabel}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          selectWorkerPreset(selectedWorkerEmail);
                          performLogin(selectedWorkerEmail, 'Worker@123');
                        }}
                        className="px-3.5 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-60"
                      >
                        Demo Login
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 mt-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                placeholder="you@servicehub.com"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] pl-3.5 pr-11 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition-all disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Continue to Portal'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center mt-6">
            Customer accounts sign in through the ServiceHub Mobile App.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
