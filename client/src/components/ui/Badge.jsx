import React from 'react';

const TONES = {
  teal: 'bg-brand-50 text-brand-700 border-brand-200/70',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/70',
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200/70',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  purple: 'bg-purple-50 text-purple-700 border-purple-200/70',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/70',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Badge({ children, tone = 'slate', className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        TONES[tone] || TONES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}
