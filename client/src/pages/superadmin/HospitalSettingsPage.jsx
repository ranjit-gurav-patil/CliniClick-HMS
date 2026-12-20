import React, { useEffect, useState, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { Upload, Trash2, Save, Building2, Palette } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast, setBranding } from '../../features/ui/uiSlice.js';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { Spinner } from '../../components/ui/Feedback.jsx';

export function HospitalSettingsPage() {
  const dispatch = useDispatch();
  const fileRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [hospital, setHospital] = useState(null);

  const [form, setForm] = useState({
    name: '',
    type: 'MULTI_SPECIALTY',
    registrationNumber: '',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    contact: { email: '', phone: '', emergencyPhone: '', website: '' },
    address: { line1: '', city: '', state: '', postalCode: '', country: 'India' },
    branding: { displayName: '', tagline: '', primaryColor: '#0f766e', accentColor: '#0891b2' },
  });

  const syncReduxBranding = (h) => {
    dispatch(
      setBranding({
        hospitalName: h?.branding?.displayName || h?.name || 'Dysonway HMS',
        tagline: h?.branding?.tagline || 'Enterprise Healthcare Operations',
        logoDataUrl: h?.branding?.logoDataUrl || '',
        logoUrl: h?.branding?.logoUrl || '',
        primaryColor: h?.branding?.primaryColor || '#0f766e',
        accentColor: h?.branding?.accentColor || '#0891b2',
        hasCustomLogo: Boolean(h?.branding?.logoDataUrl || h?.branding?.logoUrl),
      })
    );
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hospital/settings');
      const h = res.data?.data?.hospital;
      setHospital(h);
      setForm({
        name: h?.name || '',
        type: h?.type || 'MULTI_SPECIALTY',
        registrationNumber: h?.registrationNumber || '',
        timezone: h?.timezone || 'Asia/Kolkata',
        currency: h?.currency || 'INR',
        contact: {
          email: h?.contact?.email || '',
          phone: h?.contact?.phone || '',
          emergencyPhone: h?.contact?.emergencyPhone || '',
          website: h?.contact?.website || '',
        },
        address: {
          line1: h?.address?.line1 || '',
          city: h?.address?.city || '',
          state: h?.address?.state || '',
          postalCode: h?.address?.postalCode || '',
          country: h?.address?.country || 'India',
        },
        branding: {
          displayName: h?.branding?.displayName || h?.name || '',
          tagline: h?.branding?.tagline || '',
          primaryColor: h?.branding?.primaryColor || '#0f766e',
          accentColor: h?.branding?.accentColor || '#0891b2',
        },
      });
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Load failed', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/hospital/settings', form);
      const updated = res.data?.data?.hospital;
      setHospital(updated);
      syncReduxBranding(updated);
      dispatch(addToast({ type: 'success', title: 'Saved', message: 'Hospital settings & branding updated.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Save failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      dispatch(addToast({ type: 'error', title: 'File too large', message: 'Logo image must be 512KB or smaller.' }));
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      setUploadingLogo(true);
      try {
        const res = await api.post('/hospital/logo', {
          dataUrl: reader.result,
          mimeType: file.type,
        });
        const updatedHospital = { ...hospital, branding: res.data?.data?.branding };
        setHospital(updatedHospital);
        syncReduxBranding(updatedHospital);
        dispatch(
          addToast({
            type: 'success',
            title: 'Hospital Logo Uploaded',
            message: 'Your custom logo is now active across the portal and login screen.',
          })
        );
      } catch (err) {
        dispatch(addToast({ type: 'error', title: 'Upload failed', message: getApiErrorMessage(err) }));
      } finally {
        setUploadingLogo(false);
        if (fileRef.current) fileRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    try {
      const res = await api.delete('/hospital/logo');
      const updatedHospital = { ...hospital, branding: res.data?.data?.branding };
      setHospital(updatedHospital);
      syncReduxBranding(updatedHospital);
      dispatch(
        addToast({
          type: 'info',
          title: 'Logo Removed',
          message: 'Reverted to default Dysonway HMS branding.',
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) return <Spinner label="Loading hospital configuration..." />;

  const previewBranding = {
    hospitalName: form.branding.displayName || form.name || 'Dysonway HMS',
    tagline: form.branding.tagline || 'Enterprise Healthcare Operations',
    logoDataUrl: hospital?.branding?.logoDataUrl || '',
    logoUrl: hospital?.branding?.logoUrl || '',
    hasCustomLogo: Boolean(hospital?.branding?.logoDataUrl || hospital?.branding?.logoUrl),
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Hospital Branding</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
          Hospital Profile & Logo
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Upload your own hospital logo to display your name and identity on the login screen and inside every portal.
        </p>
      </div>

      {/* Logo Upload Card */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Palette className="w-4 h-4 text-brand-700" />
              Your Hospital Logo
            </div>
            <p className="text-xs text-slate-500 max-w-lg">
              Supports PNG, JPG, WebP, or SVG images (up to 512KB). Your logo is saved safely with your hospital profile.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <Button size="sm" icon={Upload} loading={uploadingLogo} onClick={() => fileRef.current?.click()}>
                {previewBranding.hasCustomLogo ? 'Replace Logo' : 'Upload Hospital Logo'}
              </Button>
              {previewBranding.hasCustomLogo && (
                <Button size="sm" variant="secondary" icon={Trash2} disabled={uploadingLogo} onClick={handleRemoveLogo}>
                  Revert to Dysonway Logo
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch gap-3 shrink-0">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center min-w-[210px]">
              <BrandLogo
                size="sm"
                branding={previewBranding}
                preferHospitalLogo={previewBranding.hasCustomLogo}
              />
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center min-w-[210px]">
              <BrandLogo
                size="sm"
                variant="light"
                branding={previewBranding}
                preferHospitalLogo={previewBranding.hasCustomLogo}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-4">
            <Building2 className="w-4 h-4 text-brand-700" />
            Hospital Details & Branding Text
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <Input
              label="Legal Hospital Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Header Display Name"
              value={form.branding.displayName}
              onChange={(e) =>
                setForm({ ...form, branding: { ...form.branding, displayName: e.target.value } })
              }
            />
            <Input
              label="Tagline / Subtitle"
              value={form.branding.tagline}
              onChange={(e) =>
                setForm({ ...form, branding: { ...form.branding, tagline: e.target.value } })
              }
            />
            <Select
              label="Facility Type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="MULTI_SPECIALTY">Multi-Specialty Hospital</option>
              <option value="SUPER_SPECIALTY">Super-Specialty Hospital</option>
              <option value="GENERAL">General Hospital</option>
              <option value="CLINIC">Clinic / Polyclinic</option>
              <option value="DIAGNOSTIC">Diagnostic Center</option>
            </Select>
            <Input
              label="Registration / License No."
              value={form.registrationNumber}
              onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Primary Color"
                type="color"
                className="h-10 p-1 cursor-pointer"
                value={form.branding.primaryColor}
                onChange={(e) =>
                  setForm({ ...form, branding: { ...form.branding, primaryColor: e.target.value } })
                }
              />
              <Input
                label="Accent Color"
                type="color"
                className="h-10 p-1 cursor-pointer"
                value={form.branding.accentColor}
                onChange={(e) =>
                  setForm({ ...form, branding: { ...form.branding, accentColor: e.target.value } })
                }
              />
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-bold text-slate-900 mb-4">Contact & Address</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <Input
              label="Contact Email"
              type="email"
              value={form.contact.email}
              onChange={(e) => setForm({ ...form, contact: { ...form.contact, email: e.target.value } })}
            />
            <Input
              label="Phone Number"
              value={form.contact.phone}
              onChange={(e) => setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })}
            />
            <Input
              label="Emergency Hotline"
              value={form.contact.emergencyPhone}
              onChange={(e) => setForm({ ...form, contact: { ...form.contact, emergencyPhone: e.target.value } })}
            />
            <Input
              label="Website"
              value={form.contact.website}
              onChange={(e) => setForm({ ...form, contact: { ...form.contact, website: e.target.value } })}
            />
            <Input
              label="Address Line"
              value={form.address.line1}
              onChange={(e) => setForm({ ...form, address: { ...form.address, line1: e.target.value } })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="City"
                value={form.address.city}
                onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })}
              />
              <Input
                label="State"
                value={form.address.state}
                onChange={(e) => setForm({ ...form, address: { ...form.address, state: e.target.value } })}
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Button type="submit" icon={Save} loading={saving}>
              Save Hospital Settings
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
