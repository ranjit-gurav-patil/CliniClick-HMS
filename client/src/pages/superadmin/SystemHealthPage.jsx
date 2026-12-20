import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Database, ShieldCheck, RefreshCw, CheckCircle2, FolderOpen } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card, StatCard } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner } from '../../components/ui/Feedback.jsx';

const FRIENDLY_COLLECTION_NAMES = {
  patients: 'Patients',
  doctors: 'Doctors',
  employees: 'Staff Directory',
  appointments: 'Appointments',
  admissions: 'IPD Admissions',
  medical_records: 'Clinical & Nursing Notes',
  prescriptions: 'Prescriptions',
  lab_orders: 'Lab Test Orders',
  lab_results: 'Lab Test Results',
  radiology_orders: 'X-Ray & Scan Orders',
  bills: 'Patient Invoices',
  payments: 'Payment Receipts',
  medicines: 'Pharmacy Medicines',
  pharmacy_transactions: 'Medicine Stock Logs',
  inventory: 'Hospital Supplies',
  suppliers: 'Vendors & Suppliers',
  purchase_orders: 'Purchase Orders',
  attendance: 'Staff Attendance',
  shifts: 'Duty Shifts',
  shift_assignments: 'Shift Rosters',
  leave_requests: 'Leave Requests',
  payroll: 'Monthly Salary Records',
  notifications: 'Alerts & Reminders',
  documents: 'Saved Documents',
  departments: 'Departments',
  users: 'Login Accounts',
  roles: 'Staff Access Groups',
  permissions: 'Access Permissions',
  audit_logs: 'Activity History',
  enquiries: 'Demo Enquiries',
  hospitals: 'Hospital Profile',
  hospital_settings: 'Hospital Preferences',
  system_modules: 'Hospital Features',
  refresh_tokens: 'Active Sessions',
};

export function SystemHealthPage() {
  const dispatch = useDispatch();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/superadmin/health');
      setHealth(res.data?.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleVerifyRecords = async () => {
    setSyncing(true);
    try {
      await api.post('/superadmin/db/sync-indexes');
      dispatch(addToast({ type: 'success', title: 'All Good', message: 'Hospital records verified successfully.' }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Check failed', message: getApiErrorMessage(err) }));
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <Spinner label="Checking hospital system status..." />;

  const isHealthy = health?.database?.state === 'connected';
  const totalRecords = (health?.collections || []).reduce((acc, c) => acc + (c.count || 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Reliability</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            System Status
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live status of your hospital records and online services.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
          <Button size="sm" icon={CheckCircle2} loading={syncing} onClick={handleVerifyRecords}>
            Verify Records
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Service Status"
          value={isHealthy ? 'Online' : 'Needs Check'}
          hint={isHealthy ? 'All hospital portals ready' : 'Unable to reach records'}
          icon={ShieldCheck}
          tone={isHealthy ? 'emerald' : 'rose'}
        />
        <StatCard
          label="Record Categories"
          value={health?.database?.totalCollections ?? 0}
          hint="Patients, billing, staff & more"
          icon={FolderOpen}
          tone="teal"
        />
        <StatCard
          label="Total Saved Entries"
          value={totalRecords}
          hint="Stored securely for your hospital"
          icon={Database}
          tone="sky"
        />
        <StatCard
          label="Running Since"
          value={`${Math.floor((health?.uptimeSeconds || 0) / 60)} min`}
          hint="Continuous uptime this session"
          icon={CheckCircle2}
          tone="indigo"
        />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Stored Hospital Records</h2>
          <Badge tone={isHealthy ? 'emerald' : 'amber'}>{isHealthy ? 'Connected' : 'Offline'}</Badge>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {(health?.collections || [])
            .filter((c) => c.collection !== 'refresh_tokens')
            .map((c) => (
              <div
                key={c.collection}
                className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-2"
              >
                <p className="text-xs font-semibold text-slate-800 truncate">
                  {FRIENDLY_COLLECTION_NAMES[c.collection] || c.model}
                </p>
                <Badge tone={c.count > 0 ? 'teal' : 'slate'}>{c.count}</Badge>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}
