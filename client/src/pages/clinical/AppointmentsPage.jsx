import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarPlus, CheckCircle, Stethoscope, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM',
];

export function AppointmentsPage() {
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const isPatient = user?.role === 'PATIENT';
  const isDoctor = user?.role === 'DOCTOR' || user?.role === 'HOSPITAL_ADMIN' || user?.role === 'SUPERADMIN';
  const isReception = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'RECEPTIONIST'].includes(user?.role);

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openBook, setOpenBook] = useState(Boolean(params.get('patientId')));
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    patientId: params.get('patientId') || '',
    doctorId: '',
    appointmentDate: new Date().toISOString().slice(0, 10),
    slotTime: '10:00 AM',
    type: 'OPD',
    reason: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [api.get('/clinical/appointments'), api.get('/clinical/doctors')];
      if (!isPatient) reqs.push(api.get('/clinical/patients'));
      const [aRes, dRes, pRes] = await Promise.all(reqs);
      setAppointments(aRes.data?.data?.appointments || []);
      const docList = dRes.data?.data?.doctors || [];
      setDoctors(docList);
      if (!form.doctorId && docList[0]) {
        setForm((f) => ({ ...f, doctorId: docList[0]._id }));
      }
      if (pRes) {
        const ptList = pRes.data?.data?.patients || [];
        setPatients(ptList);
        if (!form.patientId && ptList[0]) {
          setForm((f) => ({ ...f, patientId: ptList[0]._id }));
        }
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleBook = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/clinical/appointments', form);
      dispatch(addToast({ type: 'success', title: 'Booked', message: res.data?.message }));
      setOpenBook(false);
      setForm((f) => ({ ...f, reason: '' }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Booking Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/clinical/appointments/${id}/status`, { status });
      dispatch(addToast({ type: 'success', title: 'Updated', message: `Marked as ${status.replace(/_/g, ' ')}.` }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    }
  };

  const statusTone = (s) =>
    s === 'COMPLETED' ? 'emerald' : s === 'IN_CONSULTATION' ? 'sky' : s === 'CHECKED_IN' ? 'teal' : s === 'CANCELLED' ? 'rose' : 'amber';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            {isPatient ? 'Book Your Visit' : 'OPD & Booking Queue'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            {isPatient ? 'My Appointments' : 'Appointments'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isPatient
              ? 'Choose your doctor, date, and preferred time slot before visiting the hospital.'
              : 'Manage scheduled visits, check patients in, and start doctor consultations.'}
          </p>
        </div>
        <Button icon={CalendarPlus} onClick={() => setOpenBook(true)}>
          Book Appointment
        </Button>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading appointments..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            title="No appointments scheduled"
            description="Click 'Book Appointment' to schedule a doctor visit."
            action={<Button icon={CalendarPlus} onClick={() => setOpenBook(true)}>Book Appointment</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Token</th>
                  <th className="py-3 px-4">Date & Time</th>
                  {!isPatient && <th className="py-3 px-4">Patient</th>}
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {appointments.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-extrabold text-brand-700">#{a.tokenNumber || '—'}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-semibold text-slate-900">
                        {new Date(a.appointmentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                      <p className="text-slate-500">{a.slotTime}</p>
                    </td>
                    {!isPatient && (
                      <td className="py-3.5 px-4 text-xs">
                        <Link to={`/patients/${a.patient?._id}`} className="font-bold text-slate-900 hover:text-brand-700">
                          {a.patient?.firstName} {a.patient?.lastName === '-' ? '' : a.patient?.lastName}
                        </Link>
                        <p className="text-slate-500 font-mono">{a.patient?.mrn}</p>
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-semibold text-slate-900">{a.doctor?.user?.fullName || 'Doctor'}</p>
                      <p className="text-slate-500">{a.doctor?.department?.name || a.doctor?.specialization}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{a.reason || 'Consultation'}</td>
                    <td className="py-3.5 px-4">
                      <Badge tone={statusTone(a.status)}>{a.status.replace(/_/g, ' ')}</Badge>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        {isReception && a.status === 'SCHEDULED' && (
                          <Button size="sm" variant="secondary" icon={CheckCircle} onClick={() => setStatus(a._id, 'CHECKED_IN')}>
                            Check In
                          </Button>
                        )}
                        {isDoctor && ['SCHEDULED', 'CHECKED_IN', 'IN_CONSULTATION'].includes(a.status) && (
                          <Link to={`/consultations?appointmentId=${a._id}&patientId=${a.patient?._id}&doctorId=${a.doctor?._id}`}>
                            <Button size="sm" icon={Stethoscope}>Consult</Button>
                          </Link>
                        )}
                        {a.status === 'SCHEDULED' && (
                          <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setStatus(a._id, 'CANCELLED')}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={openBook}
        onClose={() => setOpenBook(false)}
        title="Book Doctor Appointment"
        subtitle="Select a doctor, date, and preferred time slot."
      >
        <form onSubmit={handleBook} className="space-y-4">
          {!isPatient && (
            <Select label="Patient" required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.firstName} {p.lastName === '-' ? '' : p.lastName} ({p.mrn})
                </option>
              ))}
            </Select>
          )}
          <Select label="Choose Doctor" required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
            <option value="">Select doctor...</option>
            {doctors.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} — {d.department} (Fee ₹{d.consultationFee})
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Appointment Date"
              type="date"
              required
              value={form.appointmentDate}
              onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })}
            />
            <Select label="Time Slot" value={form.slotTime} onChange={(e) => setForm({ ...form, slotTime: e.target.value })}>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </Select>
          </div>
          <Select label="Visit Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="OPD">General Visit / OPD</option>
            <option value="FOLLOW_UP">Follow-Up</option>
            <option value="TELECONSULT">Phone / Online Consultation</option>
          </Select>
          <Input
            label="Reason for Visit"
            placeholder="e.g., Fever, BP review, knee pain..."
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpenBook(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Confirm Booking</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
