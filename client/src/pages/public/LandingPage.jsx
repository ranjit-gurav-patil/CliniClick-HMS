import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Phone,
  MapPin,
  Clock,
  Stethoscope,
  CalendarDays,
  FileText,
  ShieldCheck,
  Ambulance,
  LogIn,
  Building2,
  ArrowRight,
  Mail,
} from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { api } from '../../api/axios.js';

export function LandingPage() {
  const { branding } = useSelector((state) => state.ui);
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [showcase, setShowcase] = useState({ hospital: null, departments: [], doctors: [] });

  useEffect(() => {
    let active = true;
    api
      .get('/hospital/public-showcase')
      .then((res) => {
        if (active && res.data?.data) setShowcase(res.data.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const h = showcase.hospital;
  const displayBranding = h
    ? {
        hospitalName: h.name,
        tagline: h.tagline,
        logoDataUrl: h.logoDataUrl,
        logoUrl: h.logoUrl,
        hasCustomLogo: h.hasCustomLogo,
      }
    : branding;

  const hospitalName = h?.name || branding?.hospitalName || 'Our Hospital';
  const emergencyPhone = h?.contact?.emergencyPhone || h?.contact?.phone || '';
  const addressLine = [h?.address?.line1, h?.address?.city, h?.address?.state, h?.address?.postalCode]
    .filter(Boolean)
    .join(', ');

  const portalLink = isAuthenticated
    ? user?.role === 'SUPERADMIN'
      ? '/superadmin'
      : '/dashboard'
    : '/login';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Emergency Bar */}
      {(emergencyPhone || h?.contact?.phone) && (
        <div className="bg-brand-900 text-white text-xs py-2">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-4">
              {emergencyPhone && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-teal-100">
                  <Ambulance className="w-3.5 h-3.5 text-rose-300" />
                  24×7 Emergency: <strong className="text-white">{emergencyPhone}</strong>
                </span>
              )}
              {h?.contact?.phone && h.contact.phone !== emergencyPhone && (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-teal-200">
                  <Phone className="w-3.5 h-3.5" />
                  Reception: {h.contact.phone}
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 text-teal-200">
              <Clock className="w-3.5 h-3.5" />
              OPD Timings: Mon – Sat, 9:00 AM – 7:00 PM
            </span>
          </div>
        </div>
      )}

      {/* Hospital Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="min-w-0">
            <BrandLogo size="sm" branding={displayBranding} preferHospitalLogo={Boolean(displayBranding?.hasCustomLogo)} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#departments" className="hover:text-brand-700 transition">Departments</a>
            <a href="#doctors" className="hover:text-brand-700 transition">Our Doctors</a>
            <a href="#patient-portal" className="hover:text-brand-700 transition">Patient Portal</a>
            <a href="#contact" className="hover:text-brand-700 transition">Contact</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to={portalLink}>
              <Button size="sm" icon={LogIn}>
                {isAuthenticated ? 'Open Portal' : 'Book / Login'}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Pure Hospital Identity */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/60 via-white to-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-100/70 border border-brand-200 text-brand-900 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {h?.tagline || 'Compassionate Multi-Specialty Care'}
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.1]">
              Trusted healthcare for you and your family at{' '}
              <span className="text-brand-700">{hospitalName}</span>.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Book doctor appointments online before you visit, view your diagnosis notes and prescriptions
              anytime, and access your lab reports and billing receipts securely from home.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={isAuthenticated ? '/appointments' : '/login'}>
                <Button size="lg" icon={CalendarDays}>Book Appointment</Button>
              </Link>
              <Link to={portalLink}>
                <Button variant="secondary" size="lg" icon={FileText}>
                  View My Reports & Bills
                </Button>
              </Link>
            </div>
          </div>

          {/* Quick Info Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-elevated p-6 sm:p-7 space-y-5">
            <h2 className="text-base font-extrabold text-slate-900">Quick Hospital Information</h2>
            <div className="space-y-4 text-sm text-slate-600">
              {addressLine && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Address</p>
                    <p className="text-xs mt-0.5">{addressLine}</p>
                  </div>
                </div>
              )}
              {h?.contact?.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Front Desk & Appointments</p>
                    <p className="text-xs mt-0.5">{h.contact.phone}</p>
                  </div>
                </div>
              )}
              {emergencyPhone && (
                <div className="flex items-start gap-3 p-3 rounded-xl bg-rose-50 border border-rose-200/80">
                  <Ambulance className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-rose-900 text-xs uppercase tracking-wide">24×7 Emergency</p>
                    <p className="font-extrabold text-rose-700 text-base">{emergencyPhone}</p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">OPD Hours</p>
                  <p className="text-xs mt-0.5">Monday – Saturday: 9:00 AM – 7:00 PM</p>
                  <p className="text-xs">Emergency & Pharmacy: Open 24 Hours</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Departments */}
      {showcase.departments.length > 0 && (
        <section id="departments" className="py-16 bg-slate-50 border-y border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-700 mb-1.5">Specialties</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-950">Our Departments</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {showcase.departments.map((d) => (
                <div key={d.code} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-soft">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center mb-3">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{d.name}</h3>
                  {d.description && <p className="text-xs text-slate-500 mt-1">{d.description}</p>}
                  {d.location && <p className="text-[11px] text-brand-700 font-semibold mt-2">{d.location}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Doctors */}
      {showcase.doctors.length > 0 && (
        <section id="doctors" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-700 mb-1.5">Medical Team</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-950">Consult Our Specialists</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {showcase.doctors.map((doc) => (
                <div key={doc.id} className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-700 to-cyan-600 text-white flex items-center justify-center shrink-0">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                      <Badge tone="teal">{doc.department}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-4">{doc.name}</h3>
                    <p className="text-xs font-semibold text-brand-700">{doc.specialization}</p>
                    {doc.qualifications?.length > 0 && (
                      <p className="text-xs text-slate-500 mt-1">{doc.qualifications.join(' · ')}</p>
                    )}
                    {doc.bio && <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{doc.bio}</p>}
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      {doc.experienceYears > 0 ? `${doc.experienceYears} yrs exp` : ''}
                      {doc.consultationFee > 0 ? ` · Fee ₹${doc.consultationFee}` : ''}
                    </span>
                    <Link
                      to={isAuthenticated ? '/appointments' : '/login'}
                      className="text-xs font-bold text-brand-700 hover:underline inline-flex items-center gap-1"
                    >
                      Book <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Patient Portal Info */}
      <section id="patient-portal" className="py-16 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-400">Online Patient Portal</p>
            <h2 className="text-3xl font-extrabold tracking-tight">
              Your appointments, prescriptions, and reports — anytime
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              Ask our reception desk for your personal login ID when you register. Sign in anytime to book a
              visit with your preferred doctor, read diagnosis notes, review medicines, and download billing
              receipts.
            </p>
          </div>
          <div className="lg:col-span-5 flex lg:justify-end">
            <Link to={portalLink}>
              <Button size="lg" icon={LogIn} className="bg-teal-600 hover:bg-teal-500">
                Sign In to Patient / Staff Portal
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Footer */}
      <footer id="contact" className="bg-white border-t border-slate-200/80 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" branding={displayBranding} preferHospitalLogo={Boolean(displayBranding?.hasCustomLogo)} />
          <div className="text-xs text-slate-500 text-center space-y-1">
            <p>© {new Date().getFullYear()} {hospitalName}. All rights reserved.</p>
            {h?.contact?.email && (
              <p className="inline-flex items-center gap-1">
                <Mail className="w-3 h-3" /> {h.contact.email}
              </p>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Powered by <strong className="text-slate-600">Dysonway HMS</strong>
          </p>
        </div>
      </footer>
    </div>
  );
}
