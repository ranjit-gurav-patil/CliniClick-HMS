import mongoose from 'mongoose';

const pharmacyTransactionSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    medicine: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', default: null },
    prescription: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', default: null },
    type: { type: String, enum: ['PURCHASE', 'DISPENSE', 'RETURN', 'ADJUSTMENT', 'EXPIRED'], required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, default: 0 },
    batchNumber: { type: String, trim: true, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true, collection: 'pharmacy_transactions' }
);

export const PharmacyTransaction = mongoose.model('PharmacyTransaction', pharmacyTransactionSchema);
