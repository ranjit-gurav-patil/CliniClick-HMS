import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 32 },
    type: {
      type: String,
      enum: ['MULTI_SPECIALTY', 'SUPER_SPECIALTY', 'CLINIC', 'GENERAL', 'DIAGNOSTIC'],
      default: 'MULTI_SPECIALTY',
    },
    registrationNumber: { type: String, trim: true, default: '' },
    contact: {
      email: { type: String, trim: true, lowercase: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      emergencyPhone: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' },
    },
    address: {
      line1: { type: String, trim: true, default: '' },
      line2: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'India' },
      postalCode: { type: String, trim: true, default: '' },
    },
    branding: {
      displayName: { type: String, trim: true, default: '' },
      tagline: { type: String, trim: true, default: 'Enterprise Healthcare Operations' },
      logoDataUrl: { type: String, default: '' }, // Safe base64 data URI for free/ephemeral hosting
      logoUrl: { type: String, trim: true, default: '' }, // External URL if configured later (S3/CDN)
      logoMimeType: { type: String, default: '' },
      logoUpdatedAt: { type: Date, default: null },
      primaryColor: { type: String, trim: true, default: '#0f766e' },
      accentColor: { type: String, trim: true, default: '#0891b2' },
    },
    license: {
      plan: { type: String, enum: ['STANDARD', 'PROFESSIONAL', 'ENTERPRISE'], default: 'ENTERPRISE' },
      status: { type: String, enum: ['ACTIVE', 'TRIAL', 'SUSPENDED', 'EXPIRED'], default: 'ACTIVE' },
      maxUsers: { type: Number, default: 500 },
      validUntil: { type: Date, default: null },
    },
    branches: [
      {
        name: { type: String, required: true, trim: true },
        code: { type: String, trim: true },
        address: { type: String, trim: true },
        phone: { type: String, trim: true },
        isActive: { type: Boolean, default: true },
      },
    ],
    timezone: { type: String, default: 'Asia/Kolkata' },
    currency: { type: String, default: 'INR' },
    isPrimary: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'hospitals' }
);

hospitalSchema.index({ isPrimary: 1, isActive: 1 });

export const Hospital = mongoose.model('Hospital', hospitalSchema);
