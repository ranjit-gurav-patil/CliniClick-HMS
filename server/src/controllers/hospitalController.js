import { Hospital, HospitalSetting, Department, Doctor } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { env } from '../config/env.js';
import { recordAudit } from '../services/auditService.js';

const ALLOWED_LOGO_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);

async function getPrimaryHospital() {
  let hospital = await Hospital.findOne({ isPrimary: true });
  if (!hospital) hospital = await Hospital.findOne();
  return hospital;
}

export const getPublicShowcase = asyncHandler(async (_req, res) => {
  const hospital = await Hospital.findOne({ isPrimary: true })
    .select('name code type registrationNumber contact address branding timezone')
    .lean();

  const [departments, doctors] = await Promise.all([
    Department.find({ isActive: true }).select('name code type description location').sort({ name: 1 }).lean(),
    Doctor.find({ isAvailable: true })
      .populate('user', 'fullName')
      .populate('department', 'name')
      .select('specialization qualifications experienceYears consultationFee bio availability')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      hospital: {
        name: hospital?.branding?.displayName || hospital?.name || 'City Care Hospital',
        legalName: hospital?.name || 'City Care Hospital',
        code: hospital?.code || '',
        type: hospital?.type || 'MULTI_SPECIALTY',
        registrationNumber: hospital?.registrationNumber || '',
        tagline: hospital?.branding?.tagline || 'Compassionate Multi-Specialty Care',
        logoDataUrl: hospital?.branding?.logoDataUrl || '',
        logoUrl: hospital?.branding?.logoUrl || '',
        primaryColor: hospital?.branding?.primaryColor || '#0f766e',
        accentColor: hospital?.branding?.accentColor || '#0891b2',
        hasCustomLogo: Boolean(hospital?.branding?.logoDataUrl || hospital?.branding?.logoUrl),
        contact: hospital?.contact || {},
        address: hospital?.address || {},
      },
      departments,
      doctors: doctors.map((d) => ({
        id: d._id,
        name: d.user?.fullName || 'Consultant Doctor',
        department: d.department?.name || 'General',
        specialization: d.specialization,
        qualifications: d.qualifications || [],
        experienceYears: d.experienceYears || 0,
        consultationFee: d.consultationFee || 0,
        bio: d.bio || '',
      })),
    },
  });
});

export const getPublicBranding = asyncHandler(async (_req, res) => {
  const hospital = await Hospital.findOne({ isPrimary: true })
    .select('name code branding')
    .lean();

  res.json({
    success: true,
    data: {
      hospitalName: hospital?.branding?.displayName || hospital?.name || 'Dysonway HMS',
      hospitalCode: hospital?.code || '',
      tagline: hospital?.branding?.tagline || 'Enterprise Healthcare Operations',
      logoDataUrl: hospital?.branding?.logoDataUrl || '',
      logoUrl: hospital?.branding?.logoUrl || '',
      primaryColor: hospital?.branding?.primaryColor || '#0f766e',
      accentColor: hospital?.branding?.accentColor || '#0891b2',
      hasCustomLogo: Boolean(hospital?.branding?.logoDataUrl || hospital?.branding?.logoUrl),
    },
  });
});

export const getHospitalSettings = asyncHandler(async (_req, res) => {
  const hospital = await getPrimaryHospital();
  if (!hospital) {
    throw new ApiError(404, 'Hospital record not initialized', 'HOSPITAL_NOT_FOUND');
  }
  const settings = await HospitalSetting.find({ hospital: hospital._id }).sort({ category: 1, key: 1 }).lean();
  res.json({ success: true, data: { hospital, settings } });
});

export const updateHospitalSettings = asyncHandler(async (req, res) => {
  const hospital = await getPrimaryHospital();
  if (!hospital) {
    throw new ApiError(404, 'Hospital record not initialized', 'HOSPITAL_NOT_FOUND');
  }

  const { name, type, registrationNumber, contact, address, branding, timezone, currency } = req.body;

  if (name) hospital.name = String(name).trim();
  if (type) hospital.type = type;
  if (typeof registrationNumber === 'string') hospital.registrationNumber = registrationNumber.trim();
  if (timezone) hospital.timezone = timezone;
  if (currency) hospital.currency = currency;

  if (contact && typeof contact === 'object') {
    hospital.contact = { ...hospital.contact.toObject?.(), ...hospital.contact, ...contact };
  }
  if (address && typeof address === 'object') {
    hospital.address = { ...hospital.address.toObject?.(), ...hospital.address, ...address };
  }
  if (branding && typeof branding === 'object') {
    if (typeof branding.displayName === 'string') hospital.branding.displayName = branding.displayName.trim();
    if (typeof branding.tagline === 'string') hospital.branding.tagline = branding.tagline.trim();
    if (typeof branding.primaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(branding.primaryColor)) {
      hospital.branding.primaryColor = branding.primaryColor;
    }
    if (typeof branding.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(branding.accentColor)) {
      hospital.branding.accentColor = branding.accentColor;
    }
  }

  await hospital.save();

  await recordAudit({
    req,
    action: 'HOSPITAL_SETTINGS_UPDATED',
    module: 'hospital_admin',
    resourceType: 'Hospital',
    resourceId: hospital._id,
    summary: `Updated hospital settings & branding for ${hospital.name}`,
  });

  res.json({
    success: true,
    message: 'Hospital settings updated successfully',
    data: { hospital },
  });
});

export const uploadHospitalLogo = asyncHandler(async (req, res) => {
  const { dataUrl, mimeType } = req.body;
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new ApiError(400, 'Please provide a valid image file.', 'INVALID_IMAGE');
  }

  const headerMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!headerMatch) {
    throw new ApiError(400, 'Malformed image data URL.', 'INVALID_IMAGE');
  }

  const detectedMime = (mimeType || headerMatch[1]).toLowerCase();
  if (!ALLOWED_LOGO_MIMES.has(detectedMime)) {
    throw new ApiError(400, 'Supported logo formats: PNG, JPG, WebP, and SVG.', 'UNSUPPORTED_FORMAT');
  }

  const base64Payload = headerMatch[2];
  const approxBytes = Buffer.byteLength(base64Payload, 'base64');
  const maxBytes = env.maxLogoSizeKb * 1024;
  if (approxBytes > maxBytes) {
    throw new ApiError(400, `Logo image exceeds maximum size of ${env.maxLogoSizeKb}KB.`, 'FILE_TOO_LARGE');
  }

  // Basic sanitization against script-bearing SVGs
  if (detectedMime === 'image/svg+xml') {
    const decodedSvg = Buffer.from(base64Payload, 'base64').toString('utf8');
    if (/<script|on\w+\s*=|javascript:|<iframe|<object|<embed/i.test(decodedSvg)) {
      throw new ApiError(400, 'SVG file contains disallowed executable markup.', 'UNSAFE_SVG');
    }
  }

  const hospital = await getPrimaryHospital();
  if (!hospital) {
    throw new ApiError(404, 'Hospital record not initialized', 'HOSPITAL_NOT_FOUND');
  }

  hospital.branding.logoDataUrl = dataUrl;
  hospital.branding.logoMimeType = detectedMime;
  hospital.branding.logoUpdatedAt = new Date();
  await hospital.save();

  await recordAudit({
    req,
    action: 'HOSPITAL_LOGO_UPDATED',
    module: 'hospital_admin',
    resourceType: 'Hospital',
    resourceId: hospital._id,
    summary: `Uploaded custom hospital logo (${Math.round(approxBytes / 1024)}KB ${detectedMime})`,
  });

  res.json({
    success: true,
    message: 'Hospital logo uploaded successfully',
    data: {
      branding: hospital.branding,
    },
  });
});

export const removeHospitalLogo = asyncHandler(async (req, res) => {
  const hospital = await getPrimaryHospital();
  if (!hospital) {
    throw new ApiError(404, 'Hospital record not initialized', 'HOSPITAL_NOT_FOUND');
  }

  hospital.branding.logoDataUrl = '';
  hospital.branding.logoUrl = '';
  hospital.branding.logoMimeType = '';
  hospital.branding.logoUpdatedAt = null;
  await hospital.save();

  await recordAudit({
    req,
    action: 'HOSPITAL_LOGO_REMOVED',
    module: 'hospital_admin',
    resourceType: 'Hospital',
    resourceId: hospital._id,
    summary: 'Removed custom hospital logo (reverted to Dysonway HMS branding)',
  });

  res.json({
    success: true,
    message: 'Custom logo removed. Reverted to default Dysonway HMS branding.',
    data: { branding: hospital.branding },
  });
});
