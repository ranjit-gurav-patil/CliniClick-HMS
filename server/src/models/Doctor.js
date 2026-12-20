import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    registrationNumber: { type: String, trim: true, default: '' },
    specialization: { type: String, required: true, trim: true },
    qualifications: [{ type: String, trim: true }],
    experienceYears: { type: Number, default: 0 },
    consultationFee: { type: Number, default: 0 },
    availability: [
      {
        dayOfWeek: { type: Number, min: 0, max: 6 },
        startTime: { type: String },
        endTime: { type: String },
        slotDurationMinutes: { type: Number, default: 15 },
      },
    ],
    bio: { type: String, trim: true, default: '' },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'doctors' }
);

doctorSchema.index({ hospital: 1, specialization: 1 });

export const Doctor = mongoose.model('Doctor', doctorSchema);
