import mongoose from 'mongoose';

const prescriptionSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    medicalRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'MedicalRecord', default: null },
    items: [
      {
        medicineName: { type: String, required: true, trim: true },
        medicineRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', default: null },
        dosage: { type: String, trim: true },
        frequency: { type: String, trim: true },
        durationDays: { type: Number, default: 1 },
        instructions: { type: String, trim: true },
      },
    ],
    advice: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['ACTIVE', 'DISPENSED', 'PARTIAL', 'CANCELLED'], default: 'ACTIVE' },
  },
  { timestamps: true, collection: 'prescriptions' }
);

export const Prescription = mongoose.model('Prescription', prescriptionSchema);
