import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Printer, CalendarPlus, ArrowLeft, Stethoscope, BedDouble, Receipt } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

export function PatientRecordPage() {
  const { id } = useParams();
  const user = useSelector((state) => state.auth.user);
  const branding = useSelector((state) => state.ui.branding);
  const recordId = id || 'me';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/clinical/patients/${recordId}/summary`)
      .then((res) => setData(res.data?.data))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [recordId]);

  if (loading) return <Spinner label="Loading medical record..." />;
  if (error || !data?.patient) {
    return (
      <Card>
        <EmptyState
          title="No patient record linked yet"
          description={error || 'Please ask Reception to link your login account with your patient profile.'}
          action={<Link to="/dashboard"><Button icon={ArrowLeft}>Back Home</Button></Link>}
        />
      </Card>
    );
  }

  const p = data.patient;
  const isStaff = user?.role !== 'PATIENT';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          {isStaff && (
            <Link to="/patients">
              <Button variant="secondary" size="sm" icon={ArrowLeft}>Back</Button>
            </Link>
          )}
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isStaff ? `${p.firstName} ${p.lastName === '-' ? '' : p.lastName}` : 'My Health Summary'}
          </h1>
        </div>
        <div className="flex gap-2">
          <Link to={isStaff ? `/appointments?patientId=${p._id}` : '/appointments'}>
            <Button variant="secondary" size="sm" icon={CalendarPlus}>Book Visit</Button>
          </Link>
          <Button size="sm" icon={Printer} onClick={() => window.print()}>Print Summary</Button>
        </div>
      </div>

      <Card className="print-only-sheet space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <BrandLogo size="sm" branding={branding} preferHospitalLogo={branding?.hasCustomLogo} />
          <div className="text-right text-xs text-slate-600">
            <p className="font-bold text-slate-900 text-sm">{p.firstName} {p.lastName === '-' ? '' : p.lastName}</p>
            <p className="font-mono text-brand-700">{p.mrn}</p>
            <p>{p.gender} · Blood: {p.bloodGroup} · {p.phone}</p>
          </div>
        </div>

        {/* Diagnoses & Doctor Notes */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-brand-700" /> Diagnosis, Doctor Notes & Medicines
          </h2>
          {data.consultations.length === 0 ? (
            <p className="text-xs text-slate-400">No consultation notes recorded yet.</p>
          ) : (
            data.consultations.map((c) => (
              <div key={c._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-bold text-slate-900">{c.diagnosis || 'Consultation'}</span>
                  <span className="text-slate-500">{new Date(c.createdAt).toLocaleDateString('en-IN')} · {c.doctor?.user?.fullName || 'Doctor'}</span>
                </div>
                {c.notes && <p className="text-slate-700"><strong>Note:</strong> {c.notes}</p>}
                {c.medicines?.length > 0 && (
                  <p className="text-slate-700">
                    <strong>Medicines:</strong> {c.medicines.map((m) => `${m.medicineName} (${m.dosage}, ${m.durationDays}d)`).join(' · ')}
                  </p>
                )}
                {c.recommendedTests?.length > 0 && (
                  <p className="text-slate-700">
                    <strong>Tests Advised:</strong> {c.recommendedTests.map((t) => t.name).join(', ')}
                  </p>
                )}
              </div>
            ))
          )}
        </section>

        {/* IPD Admissions */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BedDouble className="w-4 h-4 text-brand-700" /> Hospital Admissions
          </h2>
          {data.admissions.length === 0 ? (
            <p className="text-xs text-slate-400">No hospital admissions on record.</p>
          ) : (
            data.admissions.map((ad) => (
              <div key={ad._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-bold text-slate-900">{ad.admissionNumber} — {ad.wardName} Room {ad.roomNumber}</span>
                  <Badge tone={ad.status === 'ADMITTED' ? 'amber' : 'emerald'}>{ad.status}</Badge>
                </div>
                <p className="text-slate-600">{ad.diagnosis}</p>
                <p className="text-slate-700 font-semibold">
                  Running / Final Total: ₹{ad.billingSummary?.netTotal ?? 0}
                  {ad.billingSummary?.discount > 0 ? ` (includes ₹${ad.billingSummary.discount} doctor discount)` : ''}
                </p>
                {ad.dischargeSummary && <p className="text-emerald-800"><strong>Discharge Note:</strong> {ad.dischargeSummary}</p>}
              </div>
            ))
          )}
        </section>

        {/* Bills */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand-700" /> Invoices & Payment Status
          </h2>
          {data.bills.length === 0 ? (
            <p className="text-xs text-slate-400">No invoices yet.</p>
          ) : (
            data.bills.map((b) => (
              <div key={b._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex flex-wrap items-center justify-between gap-2">
                <span><strong>{b.billNumber}</strong> ({b.sourceModule}) — Total ₹{b.totalAmount}{b.discount > 0 ? ` · Discount ₹${b.discount}` : ''}</span>
                <Badge tone={b.status === 'PAID' ? 'emerald' : 'amber'}>{b.status}</Badge>
              </div>
            ))
          )}
        </section>
      </Card>
    </div>
  );
}
