import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Trash2, Printer, Stethoscope, BedDouble, IndianRupee } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

export function ConsultationsPage() {
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const branding = useSelector((state) => state.ui.branding);
  const canWrite = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR'].includes(user?.role);

  const [consultations, setConsultations] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openNew, setOpenNew] = useState(Boolean(params.get('patientId') && canWrite));
  const [saving, setSaving] = useState(false);
  const [printItem, setPrintItem] = useState(null);

  const [form, setForm] = useState({
    patientId: params.get('patientId') || '',
    appointmentId: params.get('appointmentId') || '',
    doctorId: params.get('doctorId') || '',
    chiefComplaint: '',
    diagnosis: '',
    treatmentPlan: '',
    notes: '',
    bloodPressure: '',
    temperature: '',
    spo2: '',
    followUpDate: '',
    discountAmount: '',
    discountPercent: '',
    discountReason: '',
    medicines: [{ medicineName: '', dosage: '1-0-1', frequency: 'After food', durationDays: 5, instructions: '' }],
    recommendedTests: [],
  });

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [api.get('/clinical/consultations')];
      if (canWrite) {
        reqs.push(api.get('/clinical/patients'), api.get('/clinical/doctors'));
      }
      const [cRes, pRes, dRes] = await Promise.all(reqs);
      setConsultations(cRes.data?.data?.consultations || []);
      if (pRes) {
        const ptList = pRes.data?.data?.patients || [];
        setPatients(ptList);
        if (!form.patientId && ptList[0]) setForm((f) => ({ ...f, patientId: ptList[0]._id }));
      }
      if (dRes) {
        const docList = dRes.data?.data?.doctors || [];
        setDoctors(docList);
        if (!form.doctorId && docList[0]) setForm((f) => ({ ...f, doctorId: docList[0]._id }));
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

  const addMedicine = () =>
    setForm((f) => ({
      ...f,
      medicines: [...f.medicines, { medicineName: '', dosage: '1-0-1', frequency: 'After food', durationDays: 5, instructions: '' }],
    }));

  const updateMedicine = (idx, field, value) =>
    setForm((f) => ({
      ...f,
      medicines: f.medicines.map((m, i) => (i === idx ? { ...m, [field]: value } : m)),
    }));

  const removeMedicine = (idx) =>
    setForm((f) => ({ ...f, medicines: f.medicines.filter((_, i) => i !== idx) }));

  const addTest = () =>
    setForm((f) => ({ ...f, recommendedTests: [...f.recommendedTests, { name: '', category: 'LAB', price: 0 }] }));

  const updateTest = (idx, field, value) =>
    setForm((f) => ({
      ...f,
      recommendedTests: f.recommendedTests.map((t, i) => (i === idx ? { ...t, [field]: value } : t)),
    }));

  const removeTest = (idx) =>
    setForm((f) => ({ ...f, recommendedTests: f.recommendedTests.filter((_, i) => i !== idx) }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/clinical/consultations', {
        patientId: form.patientId,
        appointmentId: form.appointmentId || null,
        doctorId: form.doctorId || null,
        chiefComplaint: form.chiefComplaint,
        diagnosis: form.diagnosis,
        treatmentPlan: form.treatmentPlan,
        notes: form.notes,
        vitals: { bloodPressure: form.bloodPressure, temperature: form.temperature, spo2: form.spo2 },
        medicines: form.medicines,
        recommendedTests: form.recommendedTests,
        discountAmount: Number(form.discountAmount || 0),
        discountPercent: Number(form.discountPercent || 0),
        discountReason: form.discountReason,
        followUpDate: form.followUpDate || null,
        generateBill: true,
      });
      dispatch(addToast({ type: 'success', title: 'Saved', message: res.data?.message }));
      setOpenNew(false);
      setPrintItem(res.data?.data?.consultation || null);
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Clinical Desk</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Diagnosis & Prescriptions
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Write diagnosis notes, prescribe medicines, request tests, and approve doctor discounts. Reception can print & bill immediately.
          </p>
        </div>
        {canWrite && (
          <Button icon={Stethoscope} onClick={() => setOpenNew(true)}>
            New Consultation
          </Button>
        )}
      </div>

      {/* Printable Prescription / Visit Sheet */}
      {printItem && (
        <Card className="print-only-sheet border-brand-300 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <BrandLogo size="sm" branding={branding} preferHospitalLogo={branding?.hasCustomLogo} />
            <div className="text-right text-xs text-slate-600">
              <p className="font-bold text-slate-900 text-sm">{printItem.doctor?.user?.fullName || 'Consultant Doctor'}</p>
              <p>{printItem.doctor?.department?.name || ''}</p>
              <p>{new Date(printItem.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div>
              <p><strong>Patient:</strong> {printItem.patient?.firstName} {printItem.patient?.lastName === '-' ? '' : printItem.patient?.lastName}</p>
              <p><strong>MRN:</strong> {printItem.patient?.mrn}</p>
            </div>
            <div className="sm:text-right">
              <p><strong>Phone:</strong> {printItem.patient?.phone || '—'}</p>
              {printItem.vitals?.bloodPressure && <p><strong>BP:</strong> {printItem.vitals.bloodPressure} · <strong>SpO₂:</strong> {printItem.vitals.spo2 || '—'}%</p>}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            {printItem.diagnosis && <p><strong>Diagnosis:</strong> {printItem.diagnosis}</p>}
            {printItem.chiefComplaint && <p><strong>Symptoms:</strong> {printItem.chiefComplaint}</p>}
            {printItem.notes && <p><strong>Doctor's Note:</strong> {printItem.notes}</p>}
            {printItem.treatmentPlan && <p><strong>Advice:</strong> {printItem.treatmentPlan}</p>}
          </div>

          {printItem.medicines?.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Rx — Prescribed Medicines</p>
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="py-2 px-3 text-left">Medicine</th>
                    <th className="py-2 px-3 text-left">Dose</th>
                    <th className="py-2 px-3 text-left">Timing</th>
                    <th className="py-2 px-3 text-left">Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {printItem.medicines.map((m, i) => (
                    <tr key={i}>
                      <td className="py-2 px-3 font-semibold">{m.medicineName}</td>
                      <td className="py-2 px-3">{m.dosage}</td>
                      <td className="py-2 px-3">{m.frequency} {m.instructions}</td>
                      <td className="py-2 px-3">{m.durationDays} days</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {printItem.recommendedTests?.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Recommended Tests / Scans</p>
              <ul className="list-disc pl-5 text-xs text-slate-700 space-y-0.5">
                {printItem.recommendedTests.map((t, i) => (
                  <li key={i}>{t.name} ({t.category}){t.price > 0 ? ` — ₹${t.price}` : ''}</li>
                ))}
              </ul>
            </div>
          )}

          {printItem.linkedBill && (
            <div className="p-3 rounded-xl bg-brand-50/60 border border-brand-200 text-xs flex flex-wrap justify-between gap-2">
              <span><strong>Bill:</strong> {printItem.linkedBill.billNumber}</span>
              {printItem.linkedBill.discount > 0 && (
                <span className="text-emerald-700 font-bold">Doctor Discount: −₹{printItem.linkedBill.discount}</span>
              )}
              <span className="font-extrabold text-slate-900">Net Payable: ₹{printItem.linkedBill.totalAmount}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 no-print">
            <Button variant="secondary" size="sm" onClick={() => setPrintItem(null)}>Close Preview</Button>
            <Button size="sm" icon={Printer} onClick={() => window.print()}>Print Prescription</Button>
          </div>
        </Card>
      )}

      {/* List of Consultations */}
      <Card padding="p-0" className="overflow-hidden no-print">
        {loading ? (
          <Spinner label="Loading consultations..." />
        ) : consultations.length === 0 ? (
          <EmptyState title="No consultation notes yet" description="Doctor diagnoses and prescriptions will appear here." />
        ) : (
          <div className="divide-y divide-slate-100">
            {consultations.map((c) => (
              <div key={c._id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-slate-50/60">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      {c.patient?.firstName} {c.patient?.lastName === '-' ? '' : c.patient?.lastName}
                    </p>
                    <Badge tone="sky">{c.patient?.mrn}</Badge>
                    <span className="text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                    {c.linkedBill?.discount > 0 && (
                      <Badge tone="emerald">
                        <IndianRupee className="w-3 h-3 mr-0.5" />
                        Discount ₹{c.linkedBill.discount}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Doctor:</strong> {c.doctor?.user?.fullName || '—'} · <strong>Diagnosis:</strong> {c.diagnosis || 'General visit'}
                  </p>
                  {c.notes && <p className="text-xs text-slate-500">{c.notes}</p>}
                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
                    {c.medicines?.length > 0 && <span>{c.medicines.length} medicine(s) prescribed</span>}
                    {c.recommendedTests?.length > 0 && <span>· {c.recommendedTests.length} test(s) advised</span>}
                    {c.linkedBill && <span>· Bill {c.linkedBill.billNumber} (₹{c.linkedBill.totalAmount})</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="secondary" icon={Printer} onClick={() => setPrintItem(c)}>
                    View / Print
                  </Button>
                  {canWrite && (
                    <Link to={`/admissions?patientId=${c.patient?._id}&diagnosis=${encodeURIComponent(c.diagnosis || '')}`}>
                      <Button size="sm" variant="ghost" icon={BedDouble}>Admit</Button>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* New Consultation Modal */}
      <Modal
        open={openNew}
        onClose={() => setOpenNew(false)}
        title="Record Diagnosis & Prescription"
        subtitle="Automatically binds to the patient record and sends bill (with doctor discount) to Reception."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Select label="Patient" required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>{p.firstName} {p.lastName === '-' ? '' : p.lastName} ({p.mrn})</option>
              ))}
            </Select>
            <Select label="Consulting Doctor" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>{d.name} (Fee ₹{d.consultationFee})</option>
              ))}
            </Select>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <Input label="Blood Pressure" placeholder="120/80" value={form.bloodPressure} onChange={(e) => setForm({ ...form, bloodPressure: e.target.value })} />
            <Input label="Temperature (°F)" placeholder="98.6" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: e.target.value })} />
            <Input label="SpO₂ (%)" placeholder="99" value={form.spo2} onChange={(e) => setForm({ ...form, spo2: e.target.value })} />
          </div>

          <Input label="Symptoms / Chief Complaint" placeholder="e.g., Fever for 3 days, headache" value={form.chiefComplaint} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} />
          <Input label="Diagnosis" required placeholder="e.g., Viral Fever / Acute Gastritis" value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
          <Textarea label="Doctor's Note & Advice" rows={2} placeholder="Clinical observations and care advice..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

          {/* Medicines */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Medicines (Rx)</p>
              <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={addMedicine}>Add Medicine</Button>
            </div>
            {form.medicines.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl">
                <input
                  className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  placeholder="Medicine name"
                  value={m.medicineName}
                  onChange={(e) => updateMedicine(idx, 'medicineName', e.target.value)}
                />
                <input
                  className="col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  placeholder="1-0-1"
                  value={m.dosage}
                  onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)}
                />
                <input
                  className="col-span-3 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  placeholder="After food"
                  value={m.frequency}
                  onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)}
                />
                <input
                  type="number"
                  className="col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  placeholder="Days"
                  value={m.durationDays}
                  onChange={(e) => updateMedicine(idx, 'durationDays', e.target.value)}
                />
                <button type="button" onClick={() => removeMedicine(idx)} className="col-span-1 text-rose-500 flex justify-center">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Further Tests */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Further Tests / Scans</p>
              <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={addTest}>Add Test</Button>
            </div>
            {form.recommendedTests.map((t, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl">
                <input
                  className="col-span-6 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  placeholder="Test name (e.g., CBC, Chest X-Ray)"
                  value={t.name}
                  onChange={(e) => updateTest(idx, 'name', e.target.value)}
                />
                <select
                  className="col-span-3 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                  value={t.category}
                  onChange={(e) => updateTest(idx, 'category', e.target.value)}
                >
                  <option value="LAB">Lab Test</option>
                  <option value="RADIOLOGY">Scan / X-Ray</option>
                </select>
                <input
                  type="number"
                  className="col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  placeholder="₹ Price"
                  value={t.price}
                  onChange={(e) => updateTest(idx, 'price', e.target.value)}
                />
                <button type="button" onClick={() => removeTest(idx)} className="col-span-1 text-rose-500 flex justify-center">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Doctor Discount */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Doctor Discount (Optional — Auto-Applied at Billing)</p>
            <div className="grid sm:grid-cols-3 gap-3">
              <Input label="Flat Discount (₹)" type="number" min="0" placeholder="0" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value, discountPercent: '' })} />
              <Input label="Or Discount (%)" type="number" min="0" max="100" placeholder="0" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: e.target.value, discountAmount: '' })} />
              <Input label="Reason" placeholder="e.g., Senior citizen / follow-up" value={form.discountReason} onChange={(e) => setForm({ ...form, discountReason: e.target.value })} />
            </div>
          </div>

          <Input label="Next Follow-Up Date" type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpenNew(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save & Send to Reception</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
