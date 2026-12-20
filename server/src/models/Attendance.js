import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    date: { type: Date, required: true, index: true },
    checkIn: { type: Date, default: null },
    checkOut: { type: Date, default: null },
    status: { type: String, enum: ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY'], default: 'PRESENT' },
    overtimeMinutes: { type: Number, default: 0 },
    source: { type: String, enum: ['MANUAL', 'WEB', 'BIOMETRIC'], default: 'WEB' },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true, collection: 'attendance' }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
