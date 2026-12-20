import mongoose from 'mongoose';

const hospitalSettingSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    category: {
      type: String,
      enum: ['GENERAL', 'BILLING', 'CLINICAL', 'SECURITY', 'NOTIFICATIONS', 'BRANDING', 'LICENSE'],
      required: true,
    },
    key: { type: String, required: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    description: { type: String, trim: true, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'hospital_settings' }
);

hospitalSettingSchema.index({ hospital: 1, key: 1 }, { unique: true });

export const HospitalSetting = mongoose.model('HospitalSetting', hospitalSettingSchema);
