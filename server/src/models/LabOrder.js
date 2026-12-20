import mongoose from 'mongoose';

const labOrderSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    orderNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    orderedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    tests: [{ name: String, code: String, price: Number }],
    priority: { type: String, enum: ['ROUTINE', 'URGENT', 'STAT'], default: 'ROUTINE' },
    sampleStatus: { type: String, enum: ['PENDING', 'COLLECTED', 'PROCESSING', 'COMPLETED'], default: 'PENDING' },
    status: { type: String, enum: ['ORDERED', 'IN_PROGRESS', 'VERIFIED', 'CANCELLED'], default: 'ORDERED', index: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true, collection: 'lab_orders' }
);

export const LabOrder = mongoose.model('LabOrder', labOrderSchema);
