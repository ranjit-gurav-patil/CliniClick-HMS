import React, { useMemo } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  LayoutDashboard,
  Users,
  CalendarDays,
  Stethoscope,
  BedDouble,
  Receipt,
  FileHeart,
} from 'lucide-react';
import { BrandLogo } from '../components/brand/BrandLogo.jsx';
import { logoutUser } from '../features/auth/authSlice.js';
import { toggleSidebar, setMobileSidebarOpen } from '../features/ui/uiSlice.js';
import { SUPERADMIN_NAV, ADMIN_EXTRA_NAV, resolveIcon } from '../constants/navigation.js';
import { ROLE_LABELS, ROLE_BADGE_TONES } from '../constants/roles.js';
import { Badge } from '../components/ui/Badge.jsx';

function getPrimaryLinksForRole(role) {
  if (role === 'PATIENT') {
    return [
      { label: 'My Home', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Book Appointment', to: '/appointments', icon: CalendarDays },
      { label: 'My Health Summary', to: '/my-health', icon: FileHeart },
      { label: 'Prescriptions & Notes', to: '/consultations', icon: Stethoscope },
      { label: 'My Admissions', to: '/admissions', icon: BedDouble },
      { label: 'My Bills & Receipts', to: '/billing', icon: Receipt },
    ];
  }
  if (role === 'RECEPTIONIST') {
    return [
      { label: 'Front Desk Home', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Register / Patients', to: '/patients', icon: Users },
      { label: 'Appointments & Queue', to: '/appointments', icon: CalendarDays },
      { label: 'Prescriptions & Print', to: '/consultations', icon: Stethoscope },
      { label: 'Admitted Patients', to: '/admissions', icon: BedDouble },
      { label: 'Bills & Collect Fees', to: '/billing', icon: Receipt },
    ];
  }
  if (role === 'DOCTOR') {
    return [
      { label: 'Doctor Home', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Appointments', to: '/appointments', icon: CalendarDays },
      { label: 'Patients', to: '/patients', icon: Users },
      { label: 'Diagnosis & Rx', to: '/consultations', icon: Stethoscope },
      { label: 'Admitted (IPD)', to: '/admissions', icon: BedDouble },
      { label: 'Bills & Discounts', to: '/billing', icon: Receipt },
    ];
  }
  if (role === 'NURSE') {
    return [
      { label: 'Nursing Home', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Admitted Patients', to: '/admissions', icon: BedDouble },
      { label: 'Patients', to: '/patients', icon: Users },
      { label: 'Doctor Notes', to: '/consultations', icon: Stethoscope },
    ];
  }
  if (role === 'ACCOUNTANT') {
    return [
      { label: 'Accounts Home', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Bills & Collect Fees', to: '/billing', icon: Receipt },
      { label: 'Admitted Patients', to: '/admissions', icon: BedDouble },
      { label: 'Patients', to: '/patients', icon: Users },
    ];
  }
  return [
    { label: 'Home', to: '/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Patients', to: '/patients', icon: Users },
    { label: 'Appointments', to: '/appointments', icon: CalendarDays },
    { label: 'Diagnosis & Rx', to: '/consultations', icon: Stethoscope },
    { label: 'Admitted (IPD)', to: '/admissions', icon: BedDouble },
    { label: 'Bills & Receipts', to: '/billing', icon: Receipt },
  ];
}

export function DashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { activeModules } = useSelector((state) => state.modules);
  const { sidebarOpen, mobileSidebarOpen, branding } = useSelector((state) => state.ui);

  const isSuperadmin = user?.role === 'SUPERADMIN';
  const isHospitalAdmin = user?.role === 'HOSPITAL_ADMIN';
  const isSimpleRole = ['PATIENT', 'RECEPTIONIST', 'DOCTOR', 'NURSE', 'ACCOUNTANT'].includes(user?.role);

  const primaryLinks = useMemo(() => getPrimaryLinksForRole(user?.role), [user?.role]);

  // Keep secondary department links clean — hide ones already covered in primary action links
  const coveredKeys = new Set(['patients', 'appointments', 'opd', 'ipd', 'billing', 'audit_security']);
  const moduleLinks = useMemo(() => {
    if (isSimpleRole) return [];
    return (activeModules || []).filter((m) => !coveredKeys.has(m.key));
  }, [activeModules, isSimpleRole]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `group flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
      isActive ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const renderSidebarContent = (collapsed = false) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
        <BrandLogo
          size="sm"
          branding={branding}
          preferHospitalLogo={branding?.hasCustomLogo}
          iconOnly={collapsed}
          showSubtitle={!collapsed}
        />
        <button
          onClick={() => dispatch(setMobileSidebarOpen(false))}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-6">
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {isSuperadmin ? 'Hospital Management' : 'Daily Work'}
            </p>
          )}
          {isSuperadmin ? (
            <>
              {SUPERADMIN_NAV.map((item) => {
                const Icon = resolveIcon(item.icon);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => dispatch(setMobileSidebarOpen(false))}
                    className={navLinkClass}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
              {!collapsed && (
                <p className="px-3 pt-4 mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Patient Care & Billing
                </p>
              )}
              {getPrimaryLinksForRole('HOSPITAL_ADMIN').slice(1).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => dispatch(setMobileSidebarOpen(false))}
                    className={navLinkClass}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </>
          ) : (
            <>
              {primaryLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => dispatch(setMobileSidebarOpen(false))}
                    className={navLinkClass}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
              {isHospitalAdmin &&
                ADMIN_EXTRA_NAV.map((item) => {
                  const Icon = resolveIcon(item.icon);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => dispatch(setMobileSidebarOpen(false))}
                      className={navLinkClass}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
            </>
          )}
        </div>

        {moduleLinks.length > 0 && (
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Other Departments
              </p>
            )}
            {moduleLinks.map((mod) => {
              const Icon = resolveIcon(mod.icon);
              return (
                <NavLink
                  key={mod.key}
                  to={`/modules/${mod.key}`}
                  onClick={() => dispatch(setMobileSidebarOpen(false))}
                  className={navLinkClass}
                  title={collapsed ? mod.name : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{mod.name}</span>}
                </NavLink>
              );
            })}
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-2 shrink-0">
        {!collapsed && (
          <div className="px-2 py-1.5 rounded-lg bg-slate-50 flex items-center justify-between text-[10px] text-slate-500">
            <span className="font-medium">Powered by</span>
            <span className="font-extrabold text-brand-700">Dysonway HMS</span>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition"
          title="Sign out"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen no-print ${sidebarOpen ? 'w-64' : 'w-[76px]'}`}>
        {renderSidebarContent(!sidebarOpen)}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={() => dispatch(setMobileSidebarOpen(false))} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-elevated">{renderSidebarContent(false)}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => dispatch(setMobileSidebarOpen(true))} className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100" aria-label="Open menu">
              <Menu className="w-5 h-5" />
            </button>
            <button onClick={() => dispatch(toggleSidebar())} className="hidden lg:inline-flex p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition" aria-label="Toggle sidebar width">
              {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
            </button>
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0" />
              <span className="text-xs font-semibold text-slate-600 truncate">{branding?.hospitalName || 'Hospital Portal'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge tone={ROLE_BADGE_TONES[user?.role] || 'slate'}>{ROLE_LABELS[user?.role] || user?.role}</Badge>
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-600 to-cyan-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(user?.fullName || 'U').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-bold text-slate-900 truncate max-w-[160px]">{user?.fullName}</p>
                <p className="text-[11px] text-slate-500 truncate max-w-[160px]">{user?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
