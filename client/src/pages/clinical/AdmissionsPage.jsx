import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { BedDouble, Plus, HeartPulse, IndianRupee, LogOut, Printer, Receipt } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

export function AdmissionsPage() {
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const branding = useSelector((state) => state.ui.branding);
  const role = user?.role;

  const canAdmit = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'RECEPTIONIST'].includes(role);
  const canAddNote = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'NURSE'].includes(role);
  const canAddCharge = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_TECH', 'RADIOLOGIST'].includes(role);
  const canDoctorAction = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR'].includes(role);

  const [admissions, setAdmissions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const [admitOpen, setAdmitOpen] = useState(Boolean(params.get('patientId') && canAdmit));
  const [noteOpen, setNoteOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [dischargeOpen, setDischargeOpen] = useState(false);

  const [admitForm, setAdmitForm] = useState({
    patientId: params.get('patientId') || '',
    doctorId: '',
    wardName: 'General Ward',
    roomNumber: 'GW-101',
    bedNumber: 'B1',
    dailyRoomRate: 2500,
    admissionType: 'IPD',
    diagnosis: params.get('diagnosis') || '',
  });
  const [noteForm, setNoteForm] = useState({ note: '', bloodPressure: '', heartRate: '', temperature: '', spo2: '' });
  const [chargeForm, setChargeForm] = useState({ category: 'MEDICINE', description: '', quantity: 1, unitPrice: 0 });
  const [discountForm, setDiscountForm] = useState({ amount: '', percent: '', reason: '' });
  const [dischargeSummary, setDischargeSummary] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [api.get('/clinical/admissions')];
      if (canAdmit) reqs.push(api.get('/clinical/patients'), api.get('/clinical/doctors'));
      const [aRes, pRes, dRes] = await Promise.all(reqs);
      const list = aRes.data?.data?.admissions || [];
      setAdmissions(list);
      if (selected) {
        const refreshed = list.find((a) => a._id === selected._id);
        setSelected(refreshed || list[0] || null);
      } else if (list[0]) {
        setSelected(list[0]);
      }
      if (pRes) {
        const pts = pRes.data?.data?.patients || [];
        setPatients(pts);
        if (!admitForm.patientId && pts[0]) setAdmitForm((f) => ({ ...f, patientId: pts[0]._id }));
      }
      if (dRes) {
        const docs = dRes.data?.data?.doctors || [];
        setDoctors(docs);
        if (!admitForm.doctorId && docs[0]) setAdmitForm((f) => ({ ...f, doctorId: docs[0]._id }));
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

  const submitAdmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/clinical/admissions', admitForm);
      dispatch(addToast({ type: 'success', title: 'Admitted', message: res.data?.message }));
      setAdmitOpen(false);
      await load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const submitNote = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.post(`/clinical/admissions/${selected._id}/notes`, noteForm);
      dispatch(addToast({ type: 'success', title: 'Saved', message: 'Sister note & vitals added.' }));
      setNoteOpen(false);
      setNoteForm({ note: '', bloodPressure: '', heartRate: '', temperature: '', spo2: '' });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const submitCharge = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await api.post(`/clinical/admissions/${selected._id}/charges`, chargeForm);
      dispatch(addToast({ type: 'success', title: 'Charge Added', message: res.data?.message }));
      setChargeOpen(false);
      setChargeForm({ category: 'MEDICINE', description: '', quantity: 1, unitPrice: 0 });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const submitDiscount = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/clinical/admissions/${selected._id}/discount`, {
        amount: Number(discountForm.amount || 0),
        percent: Number(discountForm.percent || 0),
        reason: discountForm.reason,
      });
      dispatch(addToast({ type: 'success', title: 'Discount Saved', message: 'Doctor discount will apply to final bill.' }));
      setDiscountOpen(false);
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const submitDischarge = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await api.post(`/clinical/admissions/${selected._id}/discharge`, { dischargeSummary });
      dispatch(addToast({ type: 'success', title: 'Discharged', message: res.data?.message }));
      setDischargeOpen(false);
      setDischargeSummary('');
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const s = selected?.billingSummary;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Inpatient Tracking</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Admitted Patients (IPD)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track room & bed charges, sister notes, medicines given, lab tests, doctor discounts, and discharge billing.
          </p>
        </div>
        {canAdmit && (
          <Button icon={BedDouble} onClick={() => setAdmitOpen(true)}>Admit Patient</Button>
        )}
      </div>

      {loading ? (
        <Spinner label="Loading admitted patients..." />
      ) : admissions.length === 0 ? (
        <Card>
          <EmptyState title="No admission records yet" description="Admitted patients will appear here with live room & care charges." />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Admissions List */}
          <Card padding="p-3" className="lg:col-span-4 space-y-2 no-print">
            {admissions.map((ad) => (
              <button
                key={ad._id}
                onClick={() => setSelected(ad)}
                className={`w-full text-left p-3.5 rounded-xl border transition ${
                  selected?._id === ad._id
                    ? 'bg-brand-50 border-brand-400 shadow-sm'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {ad.patient?.firstName} {ad.patient?.lastName === '-' ? '' : ad.patient?.lastName}
                  </p>
                  <Badge tone={ad.status === 'ADMITTED' ? 'amber' : 'emerald'}>{ad.status}</Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ad.wardName} · Room {ad.roomNumber || '—'} Bed {ad.bedNumber || '—'}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
                  <span className="font-mono text-brand-700">{ad.admissionNumber}</span>
                  <span className="text-slate-800">₹{ad.billingSummary?.netTotal ?? 0}</span>
                </div>
              </button>
            ))}
          </Card>

          {/* Selected Admission Detail Sheet */}
          {selected && (
            <Card className="lg:col-span-8 space-y-6 print-only-sheet">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="mb-2">
                    <BrandLogo size="sm" branding={branding} preferHospitalLogo={branding?.hasCustomLogo} />
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {selected.patient?.firstName} {selected.patient?.lastName === '-' ? '' : selected.patient?.lastName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {selected.admissionNumber} · {selected.wardName} · Room <strong>{selected.roomNumber || '—'}</strong> Bed <strong>{selected.bedNumber || '—'}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Doctor:</strong> {selected.attendingDoctor?.user?.fullName || '—'} · <strong>Diagnosis:</strong> {selected.diagnosis || '—'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 no-print">
                  <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
                  {selected.status === 'ADMITTED' && canAddNote && (
                    <Button size="sm" variant="secondary" icon={HeartPulse} onClick={() => setNoteOpen(true)}>Sister Note</Button>
                  )}
                  {selected.status === 'ADMITTED' && canAddCharge && (
                    <Button size="sm" variant="secondary" icon={Plus} onClick={() => setChargeOpen(true)}>Add Medicine / Test</Button>
                  )}
                  {selected.status === 'ADMITTED' && canDoctorAction && (
                    <>
                      <Button size="sm" variant="secondary" icon={IndianRupee} onClick={() => {
                        setDiscountForm({
                          amount: selected.doctorDiscount?.amount || '',
                          percent: selected.doctorDiscount?.percent || '',
                          reason: selected.doctorDiscount?.reason || '',
                        });
                        setDiscountOpen(true);
                      }}>Discount</Button>
                      <Button size="sm" variant="danger" icon={LogOut} onClick={() => setDischargeOpen(true)}>Discharge & Bill</Button>
                    </>
                  )}
                </div>
              </div>

              {/* Live Running Bill Summary */}
              {s && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">Room ({s.days}d × ₹{s.dailyRate})</p>
                    <p className="text-base font-extrabold text-slate-900">₹{s.roomCharge}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">Medicines & Tests</p>
                    <p className="text-base font-extrabold text-slate-900">₹{s.extraCharges}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-700">Doctor Discount</p>
                    <p className="text-base font-extrabold text-emerald-700">−₹{s.discount}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-brand-700">Net Total</p>
                    <p className="text-base font-extrabold text-brand-800">₹{s.netTotal}</p>
                  </div>
                </div>
              )}

              {/* Sister / Nursing Notes */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Sister / Doctor Notes & Vitals</h3>
                {(selected.nursingNotes || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No nursing notes recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {[...selected.nursingNotes].reverse().map((n, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="flex flex-wrap justify-between gap-2 text-slate-500 mb-1">
                          <span className="font-bold text-slate-700">{n.recordedByName || 'Nursing Staff'}</span>
                          <span>{new Date(n.recordedAt).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-800">{n.note}</p>
                        {(n.bloodPressure || n.spo2 || n.temperature) && (
                          <p className="mt-1 text-[11px] text-brand-700 font-semibold">
                            {n.bloodPressure ? `BP: ${n.bloodPressure} · ` : ''}
                            {n.heartRate ? `HR: ${n.heartRate} · ` : ''}
                            {n.temperature ? `Temp: ${n.temperature}°F · ` : ''}
                            {n.spo2 ? `SpO₂: ${n.spo2}%` : ''}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Medicines / Tests / Charges */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Medicines Given, Tests & Charges</h3>
                {(selected.charges || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No medicines or test charges added yet.</p>
                ) : (
                  <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 text-left">Type</th>
                        <th className="py-2 px-3 text-left">Description</th>
                        <th className="py-2 px-3 text-right">Qty × Rate</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {selected.charges.map((c, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3"><Badge tone="sky">{c.category}</Badge></td>
                          <td className="py-2 px-3 font-medium text-slate-800">{c.description}</td>
                          <td className="py-2 px-3 text-right text-slate-500">{c.quantity} × ₹{c.unitPrice}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">₹{c.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {selected.dischargeSummary && (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
                  <p className="font-bold text-emerald-900 mb-1">Discharge Summary</p>
                  <p className="text-emerald-800">{selected.dischargeSummary}</p>
                  {selected.finalBill && (
                    <p className="mt-2 font-bold text-slate-900 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5" /> Final Invoice: {selected.finalBill.billNumber} (₹{selected.finalBill.totalAmount})
                    </p>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Admit Patient Modal */}
      <Modal open={admitOpen} onClose={() => setAdmitOpen(false)} title="Admit Patient to Ward / Room">
        <form onSubmit={submitAdmit} className="space-y-4">
          <Select label="Patient" required value={admitForm.patientId} onChange={(e) => setAdmitForm({ ...admitForm, patientId: e.target.value })}>
            {patients.map((p) => (
              <option key={p._id} value={p._id}>{p.firstName} {p.lastName === '-' ? '' : p.lastName} ({p.mrn})</option>
            ))}
          </Select>
          <Select label="Attending Doctor" value={admitForm.doctorId} onChange={(e) => setAdmitForm({ ...admitForm, doctorId: e.target.value })}>
            {doctors.map((d) => (
              <option key={d._id} value={d._id}>{d.name}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Ward Name" required value={admitForm.wardName} onChange={(e) => setAdmitForm({ ...admitForm, wardName: e.target.value })} />
            <Input label="Room No." value={admitForm.roomNumber} onChange={(e) => setAdmitForm({ ...admitForm, roomNumber: e.target.value })} />
            <Input label="Bed No." value={admitForm.bedNumber} onChange={(e) => setAdmitForm({ ...admitForm, bedNumber: e.target.value })} />
            <Input label="Daily Room Rate (₹)" type="number" min="0" value={admitForm.dailyRoomRate} onChange={(e) => setAdmitForm({ ...admitForm, dailyRoomRate: Number(e.target.value) })} />
          </div>
          <Input label="Initial Diagnosis / Reason" value={admitForm.diagnosis} onChange={(e) => setAdmitForm({ ...admitForm, diagnosis: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAdmitOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Confirm Admission</Button>
          </div>
        </form>
      </Modal>

      {/* Sister Note Modal */}
      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Add Sister / Doctor Note & Vitals">
        <form onSubmit={submitNote} className="space-y-4">
          <Textarea label="Care Note / Observation" required rows={3} value={noteForm.note} onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Blood Pressure" placeholder="120/80" value={noteForm.bloodPressure} onChange={(e) => setNoteForm({ ...noteForm, bloodPressure: e.target.value })} />
            <Input label="Heart Rate" type="number" placeholder="76" value={noteForm.heartRate} onChange={(e) => setNoteForm({ ...noteForm, heartRate: e.target.value })} />
            <Input label="Temp (°F)" type="number" step="0.1" placeholder="98.6" value={noteForm.temperature} onChange={(e) => setNoteForm({ ...noteForm, temperature: e.target.value })} />
            <Input label="SpO₂ (%)" type="number" placeholder="99" value={noteForm.spo2} onChange={(e) => setNoteForm({ ...noteForm, spo2: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setNoteOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Note</Button>
          </div>
        </form>
      </Modal>

      {/* Add Medicine / Test Charge Modal */}
      <Modal open={chargeOpen} onClose={() => setChargeOpen(false)} title="Add Medicine, Test or Service Charge">
        <form onSubmit={submitCharge} className="space-y-4">
          <Select label="Category" value={chargeForm.category} onChange={(e) => setChargeForm({ ...chargeForm, category: e.target.value })}>
            <option value="MEDICINE">Medicine Given</option>
            <option value="TEST">Lab Test</option>
            <option value="SCAN">X-Ray / CT / MRI Scan</option>
            <option value="PROCEDURE">Procedure / Nursing Care</option>
            <option value="OTHER">Other Charge</option>
          </Select>
          <Input label="Item / Service Name" required placeholder="e.g., IV Ceftriaxone 1g / CBC Blood Test" value={chargeForm.description} onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Quantity" type="number" min="1" value={chargeForm.quantity} onChange={(e) => setChargeForm({ ...chargeForm, quantity: Number(e.target.value) })} />
            <Input label="Unit Price (₹)" type="number" min="0" value={chargeForm.unitPrice} onChange={(e) => setChargeForm({ ...chargeForm, unitPrice: Number(e.target.value) })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setChargeOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add to Bill</Button>
          </div>
        </form>
      </Modal>

      {/* Doctor Discount Modal */}
      <Modal open={discountOpen} onClose={() => setDiscountOpen(false)} title="Set Doctor Discount">
        <form onSubmit={submitDiscount} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Flat Discount (₹)" type="number" min="0" value={discountForm.amount} onChange={(e) => setDiscountForm({ ...discountForm, amount: e.target.value, percent: '' })} />
            <Input label="Or Discount (%)" type="number" min="0" max="100" value={discountForm.percent} onChange={(e) => setDiscountForm({ ...discountForm, percent: e.target.value, amount: '' })} />
          </div>
          <Input label="Reason" placeholder="e.g., Senior citizen / family concession" value={discountForm.reason} onChange={(e) => setDiscountForm({ ...discountForm, reason: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDiscountOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Discount</Button>
          </div>
        </form>
      </Modal>

      {/* Discharge Modal */}
      <Modal open={dischargeOpen} onClose={() => setDischargeOpen(false)} title="Discharge Patient & Generate Final Bill">
        <form onSubmit={submitDischarge} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            Final invoice will automatically include <strong>{s?.days || 1} day(s)</strong> room charge + medicines/tests − doctor discount = <strong>₹{s?.netTotal || 0}</strong>.
          </div>
          <Textarea label="Discharge Summary & Follow-Up Advice" required rows={4} value={dischargeSummary} onChange={(e) => setDischargeSummary(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDischargeOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={saving}>Confirm Discharge</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
