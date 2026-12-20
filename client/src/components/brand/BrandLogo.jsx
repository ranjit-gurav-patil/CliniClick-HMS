import React from 'react';

/**
 * Dysonway HMS Brand Logo Component
 * - Displays the hospital's custom uploaded logo when available (and `preferHospitalLogo` is true).
 * - Otherwise renders the crisp Dysonway HMS geometric shield-cross + ECG pulse emblem and wordmark.
 */
export function BrandLogo({
  size = 'md',
  variant = 'dark',
  showSubtitle = true,
  iconOnly = false,
  branding = null,
  preferHospitalLogo = false,
  className = '',
}) {
  const sizes = {
    sm: { box: 'w-8 h-8', text: 'text-base', badge: 'text-[9px]', imgH: 'h-8' },
    md: { box: 'w-10 h-10', text: 'text-lg', badge: 'text-[9px]', imgH: 'h-9' },
    lg: { box: 'w-12 h-12', text: 'text-2xl', badge: 'text-[10px]', imgH: 'h-11' },
  };
  const cfg = sizes[size] || sizes.md;

  const customLogo = branding?.logoDataUrl || branding?.logoUrl;
  const displayName = branding?.hospitalName || 'Dysonway HMS';
  const tagline = branding?.tagline || 'Enterprise Healthcare';
  const isLight = variant === 'light';

  if (preferHospitalLogo && customLogo) {
    return (
      <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
        <img
          src={customLogo}
          alt={displayName}
          className={`${cfg.imgH} w-auto max-w-[140px] object-contain rounded-lg shrink-0 bg-white/95 p-0.5`}
        />
        {!iconOnly && (
          <div className="min-w-0 leading-tight">
            <div
              className={`${cfg.text} font-extrabold tracking-tight truncate ${
                isLight ? 'text-white' : 'text-slate-900'
              }`}
            >
              {displayName}
            </div>
            {showSubtitle && (
              <div
                className={`text-[10px] font-semibold tracking-wide uppercase truncate ${
                  isLight ? 'text-teal-200' : 'text-slate-500'
                }`}
              >
                {tagline}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        className={`${cfg.box} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dwEmblemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="55%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#0891b2" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="48" height="48" rx="13" fill="url(#dwEmblemGrad)" />
        <rect
          x="1.25"
          y="1.25"
          width="45.5"
          height="45.5"
          rx="11.75"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />
        <path
          d="M20 10.5C20 9.67 20.67 9 21.5 9H26.5C27.33 9 28 9.67 28 10.5V20H37.5C38.33 20 39 20.67 39 21.5V26.5C39 27.33 38.33 28 37.5 28H28V37.5C28 38.33 27.33 39 26.5 39H21.5C20.67 39 20 38.33 20 37.5V28H10.5C9.67 28 9 27.33 9 26.5V21.5C9 20.67 9.67 20 10.5 20H20V10.5Z"
          fill="#ffffff"
          fillOpacity="0.18"
        />
        <path
          d="M9.5 24.5H16.5L20 16.5L24.5 31.5L28.5 21L31.5 24.5H38.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="38.5" cy="24.5" r="2.2" fill="#ccfbf1" />
      </svg>

      {!iconOnly && (
        <div className="leading-none">
          <div
            className={`${cfg.text} font-extrabold tracking-tight ${
              isLight ? 'text-white' : 'text-slate-900'
            }`}
          >
            Dyson<span className={isLight ? 'text-teal-300' : 'text-brand-700'}>way</span>
          </div>
          {showSubtitle && (
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`px-1.5 py-0.5 rounded font-extrabold tracking-wider ${cfg.badge} ${
                  isLight ? 'bg-teal-400/20 text-teal-200' : 'bg-brand-50 text-brand-700 border border-brand-200/70'
                }`}
              >
                HMS
              </span>
              <span
                className={`text-[9px] font-semibold tracking-widest uppercase ${
                  isLight ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                Enterprise
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
