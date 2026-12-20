import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Blocks,
  Stethoscope,
  CalendarDays,
  ArrowRight,
  Lock,
  Building2,
  Activity,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { Card, StatCard } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';
import { MODULE_CATEGORY_LABELS, AUDIT_ACTION_LABELS } from '../../constants/navigation.js';

export function SuperadminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/superadmin/overview');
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

  if (loading) return <Spinner label="Loading hospital summary..." />;
  if (error) {
    return (
      <Card>
        <EmptyState
          title="Could not load hospital overview"
          description={error}
          action={<Button onClick={load} icon={RefreshCw}>Try Again</Button>}
        />
      </Card>
    );
  }

  const kpis = data?.kpis || {};
  const categoryData = (data?.moduleCategoryBreakdown || []).map((c) => ({
    name: (MODULE_CATEGORY_LABELS[c.category] || c.category).split(' ')[0],
    active: c.enabled,
    total: c.total,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            Hospital Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            {data?.hospital?.name || 'Dysonway Care Hospital'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            At-a-glance snapshot of your patients, doctors, active departments, and recent activity.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
          <Link to="/superadmin/modules">
            <Button size="sm" icon={Blocks}>
              Hospital Features
            </Button>
          </Link>
        </div>
      </div>

      {/* Hospital KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Registered Patients"
          value={kpis.patientCount ?? 0}
          hint={`${kpis.appointmentCount ?? 0} appointments recorded`}
          icon={CalendarDays}
          tone="teal"
        />
        <StatCard
          label="Doctors & Staff"
          value={(kpis.doctorCount ?? 0) + (kpis.employeeCount ?? 0)}
          hint={`${kpis.doctorCount ?? 0} doctors · ${kpis.totalUsers ?? 0} total logins`}
          icon={Stethoscope}
          tone="sky"
        />
        <StatCard
          label="Active Features"
          value={`${kpis.enabledModules ?? 0} / ${kpis.totalModules ?? 0}`}
          hint={`${kpis.disabledModules ?? 0} paused`}
          icon={Blocks}
          tone="indigo"
        />
        <StatCard
          label="New Enquiries"
          value={kpis.pendingEnquiries ?? 0}
          hint="Waiting for a callback"
          icon={Users}
          tone="amber"
        />
      </div>

      {/* Middle Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Active Hospital Features</h2>
              <p className="text-xs text-slate-500">Turned-on departments compared with total available</p>
            </div>
            <Link
              to="/superadmin/modules"
              className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="total" name="Available" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="active" name="Turned On" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-1">Quick Management</h2>
            <p className="text-xs text-slate-500 mb-4">Common actions for hospital leadership</p>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">Hospital Plan</p>
                <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                  {data?.hospital?.license?.plan === 'ENTERPRISE' ? 'Full Hospital Suite' : (data?.hospital?.license?.plan || 'Full Hospital Suite')}
                </p>
              </div>
              <Badge tone="emerald">{data?.hospital?.license?.status === 'ACTIVE' ? 'Active' : (data?.hospital?.license?.status || 'Active')}</Badge>
            </div>

            <div className="space-y-2">
              {[
                { to: '/superadmin/hospital-settings', icon: Building2, label: 'Hospital Name, Address & Logo' },
                { to: '/superadmin/users', icon: Users, label: 'Manage Doctors, Staff & Logins' },
                { to: '/superadmin/roles', icon: Lock, label: 'Set Staff Access Rights' },
                { to: '/superadmin/health', icon: Activity, label: 'Check System Status & Records' },
              ].map(({ to, icon: Icon, label }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200/70 hover:border-brand-300 hover:bg-brand-50/40 transition text-sm font-medium text-slate-700"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-brand-700" />
                    {label}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Hospital Activity</h2>
            <p className="text-xs text-slate-500">Latest sign-ins and administrative changes</p>
          </div>
          <Link
            to="/superadmin/audit-logs"
            className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
          >
            View full history <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {(data?.recentAudits || []).length === 0 ? (
          <EmptyState title="No recent activity" description="Staff sign-ins and updates will appear here automatically." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Activity</th>
                  <th className="py-2.5 pr-4">Details</th>
                  <th className="py-2.5 pr-4">By</th>
                  <th className="py-2.5 pr-4">Outcome</th>
                  <th className="py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.recentAudits.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-slate-800 whitespace-nowrap">
                      {AUDIT_ACTION_LABELS[log.action] || log.action.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{log.summary}</td>
                    <td className="py-3 pr-4 text-slate-500 whitespace-nowrap">{log.actorEmail || 'System'}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={log.status === 'SUCCESS' ? 'emerald' : log.status === 'WARNING' ? 'amber' : 'rose'}>
                        {log.status === 'SUCCESS' ? 'Completed' : log.status === 'WARNING' ? 'Notice' : 'Failed'}
                      </Badge>
                    </td>
                    <td className="py-3 text-right text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
