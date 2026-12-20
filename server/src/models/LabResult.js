import mongoose from 'mongoose';

const labResultSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    labOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'LabOrder', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    testName: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    unit: { type: String, trim: true, default: '' },
    referenceRange: { type: String, trim: true, default: '' },
    flag: { type: String, enum: ['NORMAL', 'LOW', 'HIGH', 'CRITICAL'], default: 'NORMAL' },
    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'lab_results' }
);

export const LabResult = mongoose.model('LabResult', labResultSchema);
