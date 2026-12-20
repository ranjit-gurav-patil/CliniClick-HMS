import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    type: {
      type: String,
      enum: ['CLINICAL', 'DIAGNOSTIC', 'PHARMACY', 'ADMINISTRATIVE', 'EMERGENCY', 'SUPPORT'],
      default: 'CLINICAL',
    },
    description: { type: String, trim: true, default: '' },
    headDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    location: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'departments' }
);

departmentSchema.index({ hospital: 1, code: 1 }, { unique: true });

export const Department = mongoose.model('Department', departmentSchema);
