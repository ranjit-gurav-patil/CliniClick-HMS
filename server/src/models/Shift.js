import mongoose from 'mongoose';

const shiftSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    type: { type: String, enum: ['MORNING', 'EVENING', 'NIGHT', 'CUSTOM'], default: 'MORNING' },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    graceMinutes: { type: Number, default: 15 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'shifts' }
);

shiftSchema.index({ hospital: 1, code: 1 }, { unique: true });

export const Shift = mongoose.model('Shift', shiftSchema);
