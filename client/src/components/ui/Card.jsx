import React from 'react';

export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-2xl shadow-soft ${padding} ${className}`}>
      {children}
    </div>
  );
}

const STAT_TONES = {
  teal: 'bg-brand-50 text-brand-700 border-brand-100',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  rose: 'bg-rose-50 text-rose-700 border-rose-100',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'teal' }) {
  return (
    <Card className="hover:border-slate-300/90 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 truncate">{label}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl border shrink-0 ${STAT_TONES[tone] || STAT_TONES.teal}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
