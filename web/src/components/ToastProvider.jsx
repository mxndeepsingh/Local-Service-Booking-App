import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, Bell, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: { icon: CheckCircle2, cls: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  error: { icon: AlertTriangle, cls: 'text-rose-600 bg-rose-50 border-rose-200' },
  info: { icon: Info, cls: 'text-blue-600 bg-blue-50 border-blue-200' },
  notification: { icon: Bell, cls: 'text-brand-600 bg-brand-50 border-brand-200' },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [liveMessage, setLiveMessage] = useState('');
  const regionRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = 'info', duration = 5000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      setLiveMessage(`${title ? `${title}: ` : ''}${message || ''}`);

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  useEffect(() => {
    const el = regionRef.current;
    if (!el || typeof el.showPopover !== 'function') return;
    try {
      if (toasts.length > 0 && !el.matches(':popover-open')) {
        el.showPopover();
      } else if (toasts.length === 0 && el.matches(':popover-open')) {
        el.hidePopover();
      }
    } catch {
      // Fallback if popover API unavailable
    }
  }, [toasts.length]);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {/* Screen-reader live region outside popover */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      {/* Persistent toast container using popover="manual" */}
      <div
        ref={regionRef}
        popover="manual"
        role="region"
        aria-label="Notifications"
        className="toast-popover fixed bottom-5 right-5 z-50 flex flex-col gap-3 w-[min(380px,calc(100vw-2rem))]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const cfg = ICONS[toast.type] || ICONS.info;
            const Icon = cfg.icon;
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 40, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.96 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="bg-white border border-slate-200 rounded-2xl shadow-lg p-4 flex items-start gap-3"
              >
                <div className={`p-2 rounded-xl border shrink-0 ${cfg.cls}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  {toast.title && (
                    <p className="text-sm font-semibold text-navy truncate">{toast.title}</p>
                  )}
                  {toast.message && (
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Close notification"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};
