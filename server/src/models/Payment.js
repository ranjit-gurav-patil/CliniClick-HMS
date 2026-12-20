import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    receiptNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    bill: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'INSURANCE', 'OTHER'], default: 'CASH' },
    referenceNumber: { type: String, trim: true, default: '' },
    type: { type: String, enum: ['PAYMENT', 'REFUND'], default: 'PAYMENT' },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'payments' }
);

export const Payment = mongoose.model('Payment', paymentSchema);
