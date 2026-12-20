import mongoose from 'mongoose';

const billSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    billNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    admission: { type: mongoose.Schema.Types.ObjectId, ref: 'Admission', default: null },
    consultation: { type: mongoose.Schema.Types.ObjectId, ref: 'MedicalRecord', default: null },
    sourceModule: { type: String, enum: ['OPD', 'IPD', 'PHARMACY', 'LAB', 'RADIOLOGY', 'EMERGENCY', 'PACKAGE'], default: 'OPD' },
    items: [
      {
        description: { type: String, required: true },
        quantity: { type: Number, default: 1 },
        unitPrice: { type: Number, required: true },
        taxRate: { type: Number, default: 0 },
        total: { type: Number, required: true },
      },
    ],
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    discountReason: { type: String, trim: true, default: '' },
    discountBy: { type: String, trim: true, default: '' },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    balanceAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['DRAFT', 'UNPAID', 'PARTIAL', 'PAID', 'REFUNDED', 'CANCELLED'], default: 'UNPAID', index: true },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'bills' }
);

export const Bill = mongoose.model('Bill', billSchema);
