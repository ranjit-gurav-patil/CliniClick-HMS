import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    appointmentDate: { type: Date, required: true, index: true },
    slotTime: { type: String, required: true, trim: true },
    tokenNumber: { type: Number, default: null },
    type: { type: String, enum: ['OPD', 'FOLLOW_UP', 'TELECONSULT', 'EMERGENCY'], default: 'OPD' },
    status: {
      type: String,
      enum: ['SCHEDULED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
      default: 'SCHEDULED',
      index: true,
    },
    reason: { type: String, trim: true, default: '' },
    source: { type: String, enum: ['ONLINE', 'RECEPTION', 'DOCTOR'], default: 'RECEPTION' },
    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'appointments' }
);

appointmentSchema.index({ doctor: 1, appointmentDate: 1, status: 1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema);
