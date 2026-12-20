import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  RefreshCw,
  Activity,
  Bell,
  UserPlus,
  CalendarPlus,
  Stethoscope,
  BedDouble,
  Receipt,
  FileHeart,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { Card, StatCard } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';
import { ROLE_LABELS } from '../../constants/roles.js';
import { resolveIcon } from '../../constants/navigation.js';

function getQuickActions(role) {
  if (role === 'PATIENT') {
    return [
      { to: '/appointments', icon: CalendarPlus, label: 'Book Appointment', desc: 'Pick doctor, date & time' },
      { to: '/my-health', icon: FileHeart, label: 'My Health Summary', desc: 'Diagnosis, notes & history' },
      { to: '/consultations', icon: Stethoscope, label: 'Prescriptions', desc: 'View & print medicines' },
      { to: '/billing', icon: Receipt, label: 'My Bills & Receipts', desc: 'Check payments & print' },
    ];
  }
  if (role === 'RECEPTIONIST') {
    return [
      { to: '/patients', icon: UserPlus, label: 'Register Patient', desc: 'Add patient & create login' },
      { to: '/appointments', icon: CalendarPlus, label: 'Book / Check-In', desc: 'Manage today’s queue' },
      { to: '/consultations', icon: Stethoscope, label: 'Print Prescription', desc: 'Doctor notes & tests' },
      { to: '/billing', icon: Receipt, label: 'Collect Fee & Print', desc: 'Discounts auto-applied' },
    ];
  }
  if (role === 'DOCTOR') {
    return [
      { to: '/consultations', icon: Stethoscope, label: 'New Diagnosis & Rx', desc: 'Notes, meds, tests & discount' },
      { to: '/appointments', icon: CalendarPlus, label: 'Today’s Queue', desc: 'Check scheduled patients' },
      { to: '/admissions', icon: BedDouble, label: 'Admitted Patients', desc: 'IPD care, discount & discharge' },
      { to: '/patients', icon: UserPlus, label: 'Patient Records', desc: 'Full history & reports' },
    ];
  }
  if (role === 'NURSE') {
    return [
      { to: '/admissions', icon: BedDouble, label: 'Add Sister Note / Vitals', desc: 'Track admitted patients' },
      { to: '/patients', icon: UserPlus, label: 'Patients', desc: 'View patient details' },
      { to: '/consultations', icon: Stethoscope, label: 'Doctor Notes', desc: 'Read prescriptions' },
    ];
  }
  return [
    { to: '/patients', icon: UserPlus, label: 'Patients', desc: 'Register & create logins' },
    { to: '/appointments', icon: CalendarPlus, label: 'Appointments', desc: 'Book & manage visits' },
    { to: '/consultations', icon: Stethoscope, label: 'Diagnosis & Rx', desc: 'Prescriptions & discounts' },
    { to: '/admissions', icon: BedDouble, label: 'Admitted (IPD)', desc: 'Rooms, notes & billing' },
  ];
}

export function RoleDashboard() {
  const user = useSelector((state) => state.auth.user);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res.data?.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Spinner label="Loading your home screen..." />;
  if (error) {
    return (
      <Card>
        <EmptyState title="Could not load your dashboard" description={error} action={<Button onClick={load} icon={RefreshCw}>Try Again</Button>} />
      </Card>
    );
  }

  const quickActions = getQuickActions(user?.role);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            {ROLE_LABELS[user?.role] || user?.role} Home
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Welcome, {user?.fullName || 'Team Member'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Quick actions and today’s live hospital summary.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>Refresh</Button>
      </div>

      {/* Clear Action Buttons */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {quickActions.map(({ to, icon: Icon, label, desc }) => (
          <Link
            key={to}
            to={to}
            className="group bg-white rounded-2xl border border-slate-200/90 shadow-soft p-5 hover:border-brand-400 hover:bg-brand-50/30 transition flex items-start justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="w-10 h-10 rounded-xl bg-brand-700 text-white flex items-center justify-center shadow-sm">
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-sm font-extrabold text-slate-900 pt-1">{label}</p>
              <p className="text-xs text-slate-500">{desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-700 shrink-0 mt-1 transition" />
          </Link>
        ))}
      </div>

      {/* Live Numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {(data?.stats || []).map((st) => (
          <StatCard key={st.key} label={st.label} value={st.value} icon={Activity} tone={st.tone} />
        ))}
      </div>

      {/* Alerts */}
      {(data?.recentNotifications || []).length > 0 && (
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-brand-700" />
            <h2 className="text-base font-bold text-slate-900">Your Recent Alerts & Reminders</h2>
          </div>
          <div className="space-y-2.5">
            {data.recentNotifications.map((n) => (
              <div key={n._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                </div>
                <Badge tone={n.type === 'ALERT' ? 'rose' : 'teal'}>{n.type.replace(/_/g, ' ')}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Additional Departments only for Admin/Back-office roles */}
      {!['PATIENT', 'RECEPTIONIST', 'DOCTOR', 'NURSE', 'ACCOUNTANT'].includes(user?.role) && (data?.activeModules || []).length > 0 && (
        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-3">Other Departments</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.activeModules.map((mod) => {
              const Icon = resolveIcon(mod.icon);
              return (
                <Link key={mod.key} to={`/modules/${mod.key}`} className="p-3.5 rounded-xl border border-slate-200/80 hover:border-brand-300 flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                  <Icon className="w-4 h-4 text-brand-700 shrink-0" />
                  <span className="truncate">{mod.name}</span>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
