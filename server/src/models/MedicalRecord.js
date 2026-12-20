import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    admission: { type: mongoose.Schema.Types.ObjectId, ref: 'Admission', default: null },
    recordType: {
      type: String,
      enum: ['CONSULTATION', 'NURSING_NOTE', 'VITALS', 'DIAGNOSIS', 'EMERGENCY', 'OT_NOTE', 'DISCHARGE'],
      default: 'CONSULTATION',
    },
    chiefComplaint: { type: String, trim: true, default: '' },
    diagnosis: { type: String, trim: true, default: '' },
    treatmentPlan: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    vitals: {
      bloodPressure: String,
      heartRate: Number,
      temperature: Number,
      spo2: Number,
      weightKg: Number,
      heightCm: Number,
    },
    medicines: [
      {
        medicineName: { type: String, required: true, trim: true },
        dosage: { type: String, trim: true, default: '' },
        frequency: { type: String, trim: true, default: '' },
        durationDays: { type: Number, default: 5 },
        instructions: { type: String, trim: true, default: '' },
      },
    ],
    recommendedTests: [
      {
        name: { type: String, required: true, trim: true },
        category: { type: String, enum: ['LAB', 'RADIOLOGY', 'OTHER'], default: 'LAB' },
        price: { type: Number, default: 0 },
      },
    ],
    doctorDiscount: {
      amount: { type: Number, default: 0, min: 0 },
      percent: { type: Number, default: 0, min: 0, max: 100 },
      reason: { type: String, trim: true, default: '' },
    },
    linkedBill: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', default: null },
    followUpDate: { type: Date, default: null },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'medical_records' }
);

medicalRecordSchema.index({ patient: 1, createdAt: -1 });

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);
