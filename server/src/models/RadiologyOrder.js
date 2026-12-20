import mongoose from 'mongoose';

const radiologyOrderSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    orderNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    orderedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    modality: { type: String, enum: ['XRAY', 'CT', 'MRI', 'ULTRASOUND', 'OTHER'], required: true },
    bodyPart: { type: String, trim: true, default: '' },
    scheduledAt: { type: Date, default: null },
    findings: { type: String, trim: true, default: '' },
    impression: { type: String, trim: true, default: '' },
    attachments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Document' }],
    status: { type: String, enum: ['ORDERED', 'SCHEDULED', 'PERFORMED', 'VERIFIED', 'CANCELLED'], default: 'ORDERED', index: true },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'radiology_orders' }
);

export const RadiologyOrder = mongoose.model('RadiologyOrder', radiologyOrderSchema);
