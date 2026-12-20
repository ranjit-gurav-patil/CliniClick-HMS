import mongoose from 'mongoose';

const admissionSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    admissionNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    attendingDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    wardName: { type: String, trim: true, default: '' },
    roomNumber: { type: String, trim: true, default: '' },
    bedNumber: { type: String, trim: true, default: '' },
    dailyRoomRate: { type: Number, default: 2500, min: 0 },
    admissionType: { type: String, enum: ['IPD', 'EMERGENCY', 'DAY_CARE', 'ICU'], default: 'IPD' },
    admittedAt: { type: Date, default: Date.now },
    dischargedAt: { type: Date, default: null },
    status: { type: String, enum: ['ADMITTED', 'TRANSFERRED', 'DISCHARGED', 'DECEASED'], default: 'ADMITTED', index: true },
    diagnosis: { type: String, trim: true, default: '' },
    dischargeSummary: { type: String, trim: true, default: '' },
    nursingNotes: [
      {
        note: { type: String, required: true, trim: true },
        bloodPressure: { type: String, trim: true, default: '' },
        heartRate: { type: Number, default: null },
        temperature: { type: Number, default: null },
        spo2: { type: Number, default: null },
        recordedByName: { type: String, trim: true, default: '' },
        recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        recordedAt: { type: Date, default: Date.now },
      },
    ],
    charges: [
      {
        category: {
          type: String,
          enum: ['MEDICINE', 'TEST', 'SCAN', 'ROOM', 'PROCEDURE', 'CONSULTATION', 'OTHER'],
          default: 'MEDICINE',
        },
        description: { type: String, required: true, trim: true },
        quantity: { type: Number, default: 1, min: 0.1 },
        unitPrice: { type: Number, default: 0, min: 0 },
        total: { type: Number, default: 0, min: 0 },
        addedByName: { type: String, trim: true, default: '' },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    doctorDiscount: {
      amount: { type: Number, default: 0, min: 0 },
      percent: { type: Number, default: 0, min: 0, max: 100 },
      reason: { type: String, trim: true, default: '' },
      givenByName: { type: String, trim: true, default: '' },
      givenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    finalBill: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', default: null },
  },
  { timestamps: true, collection: 'admissions' }
);

export const Admission = mongoose.model('Admission', admissionSchema);
