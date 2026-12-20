import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { UserPlus, Search, KeyRound, Eye, CalendarPlus, CheckCircle2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

export function PatientsPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const canRegister = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(user?.role);

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [enableLoginTarget, setEnableLoginTarget] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: '', loginPassword: '' });

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    gender: 'MALE',
    dateOfBirth: '',
    bloodGroup: 'UNKNOWN',
    phone: '',
    email: '',
    address: '',
    allergies: '',
    chronicConditions: '',
    emergencyName: '',
    emergencyPhone: '',
    createLogin: true,
    loginPassword: '',
  });

  const load = async (q = search) => {
    setLoading(true);
    try {
      const res = await api.get('/clinical/patients', { params: { search: q || undefined } });
      setPatients(res.data?.data?.patients || []);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('');
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/clinical/patients', {
        ...form,
        emergencyContact: { name: form.emergencyName, phone: form.emergencyPhone },
      });
      dispatch(addToast({ type: 'success', title: 'Patient Registered', message: res.data?.message }));
      setOpenModal(false);
      setForm({
        firstName: '',
        lastName: '',
        gender: 'MALE',
        dateOfBirth: '',
        bloodGroup: 'UNKNOWN',
        phone: '',
        email: '',
        address: '',
        allergies: '',
        chronicConditions: '',
        emergencyName: '',
        emergencyPhone: '',
        createLogin: true,
        loginPassword: '',
      });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Registration Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const handleEnableLogin = async (e) => {
    e.preventDefault();
    if (!enableLoginTarget) return;
    setSaving(true);
    try {
      await api.patch(`/clinical/patients/${enableLoginTarget._id}`, {
        email: loginForm.email,
        enableLogin: true,
        loginPassword: loginForm.loginPassword,
      });
      dispatch(
        addToast({
          type: 'success',
          title: 'Patient Login Created',
          message: `${enableLoginTarget.firstName} can now sign in with ${loginForm.email}.`,
        })
      );
      setEnableLoginTarget(null);
      setLoginForm({ email: '', loginPassword: '' });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Patient Desk</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Patients
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Register new patients, give them portal login details, and view complete medical history.
          </p>
        </div>
        {canRegister && (
          <Button icon={UserPlus} onClick={() => setOpenModal(true)}>
            Register Patient
          </Button>
        )}
      </div>

      <Card padding="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(search);
          }}
          className="flex gap-3"
        >
          <div className="flex-1">
            <Input
              icon={Search}
              placeholder="Search by patient name, MRN ID, phone, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </Card>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading patients..." />
        ) : patients.length === 0 ? (
          <EmptyState
            title="No patients found"
            description="Click 'Register Patient' to onboard your first patient."
            action={canRegister && <Button icon={UserPlus} onClick={() => setOpenModal(true)}>Register Patient</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Patient</th>
                  <th className="py-3 px-4">Phone / Info</th>
                  <th className="py-3 px-4">Medical Notes</th>
                  <th className="py-3 px-4">Portal Login</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {patients.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-slate-900">{p.firstName} {p.lastName === '-' ? '' : p.lastName}</p>
                      <p className="text-xs font-mono text-brand-700">{p.mrn}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">{p.phone}</p>
                      <p>{p.gender} · Blood: <strong>{p.bloodGroup}</strong></p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {p.chronicConditions?.length > 0 && <p>{p.chronicConditions.join(', ')}</p>}
                      {p.allergies?.length > 0 && (
                        <p className="text-rose-600 font-semibold">Allergy: {p.allergies.join(', ')}</p>
                      )}
                      {!p.chronicConditions?.length && !p.allergies?.length && <span className="text-slate-400">None noted</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.user ? (
                        <div className="space-y-0.5">
                          <Badge tone="emerald">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Login Ready
                          </Badge>
                          <p className="text-[11px] text-slate-500">{p.user.email}</p>
                        </div>
                      ) : (
                        <Badge tone="slate">No Login Yet</Badge>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        {canRegister && !p.user && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={KeyRound}
                            onClick={() => {
                              setEnableLoginTarget(p);
                              setLoginForm({ email: p.email || '', loginPassword: '' });
                            }}
                          >
                            Create Login
                          </Button>
                        )}
                        <Link to={`/appointments?patientId=${p._id}`}>
                          <Button size="sm" variant="ghost" icon={CalendarPlus}>Book</Button>
                        </Link>
                        <Link to={`/patients/${p._id}`}>
                          <Button size="sm" variant="ghost" icon={Eye}>Record</Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Register Patient Modal */}
      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Register New Patient"
        subtitle="Creates a patient ID and optionally sets up their online portal login."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="First Name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <Input label="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            <Input label="Phone Number" required placeholder="+91 98..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email Address" type="email" placeholder="Required if creating login" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Select label="Gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input label="Date of Birth" type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
              <Select label="Blood Group" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {['UNKNOWN', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </Select>
            </div>
          </div>

          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Allergies (comma separated)" placeholder="e.g., Penicillin" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
            <Input label="Existing Conditions" placeholder="e.g., Diabetes, BP" value={form.chronicConditions} onChange={(e) => setForm({ ...form, chronicConditions: e.target.value })} />
            <Input label="Emergency Contact Name" value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} />
            <Input label="Emergency Contact Phone" value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} />
          </div>

          <div className="p-4 rounded-2xl bg-brand-50/70 border border-brand-200 space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-bold text-brand-900 cursor-pointer">
              <input
                type="checkbox"
                checked={form.createLogin}
                onChange={(e) => setForm({ ...form, createLogin: e.target.checked })}
                className="rounded border-brand-400 text-brand-700"
              />
              Create Patient Portal Login (so patient can book visits & view reports)
            </label>
            {form.createLogin && (
              <Input
                label="Set Password for Patient"
                type="text"
                required
                placeholder="Min 8 characters (share with patient)"
                value={form.loginPassword}
                onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
              />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Register Patient</Button>
          </div>
        </form>
      </Modal>

      {/* Enable Login Modal for existing patient */}
      <Modal
        open={Boolean(enableLoginTarget)}
        onClose={() => setEnableLoginTarget(null)}
        title={`Create Login — ${enableLoginTarget?.firstName || ''}`}
        subtitle="Give the patient access to their appointments, doctor notes, reports, and bills."
      >
        <form onSubmit={handleEnableLogin} className="space-y-4">
          <Input
            label="Patient Login Email"
            type="email"
            required
            value={loginForm.email}
            onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
          />
          <Input
            label="Password"
            type="text"
            required
            placeholder="Min 8 characters"
            value={loginForm.loginPassword}
            onChange={(e) => setLoginForm({ ...loginForm, loginPassword: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEnableLoginTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Enable Login</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
