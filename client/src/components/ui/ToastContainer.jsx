import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { removeToast } from '../../features/ui/uiSlice.js';

const STYLES = {
  success: { icon: CheckCircle2, border: 'border-emerald-200 bg-emerald-50 text-emerald-900', iconColor: 'text-emerald-600' },
  error: { icon: XCircle, border: 'border-rose-200 bg-rose-50 text-rose-900', iconColor: 'text-rose-600' },
  warning: { icon: AlertTriangle, border: 'border-amber-200 bg-amber-50 text-amber-900', iconColor: 'text-amber-600' },
  info: { icon: Info, border: 'border-sky-200 bg-sky-50 text-sky-900', iconColor: 'text-sky-600' },
};

function ToastItem({ toast }) {
  const dispatch = useDispatch();
  const cfg = STYLES[toast.type] || STYLES.info;
  const Icon = cfg.icon;

  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), 4500);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-elevated max-w-sm w-full animate-slide-up ${cfg.border}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
      <div className="flex-1 min-w-0">
        {toast.title && <p className="text-xs font-bold">{toast.title}</p>}
        <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{toast.message}</p>
      </div>
      <button
        onClick={() => dispatch(removeToast(toast.id))}
        className="opacity-60 hover:opacity-100 p-0.5"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useSelector((state) => state.ui.toasts);
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
