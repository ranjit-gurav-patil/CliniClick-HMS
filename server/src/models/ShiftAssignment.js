import mongoose from 'mongoose';

const shiftAssignmentSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
    date: { type: Date, required: true, index: true },
    status: { type: String, enum: ['ASSIGNED', 'SWAP_REQUESTED', 'SWAPPED', 'COMPLETED', 'CANCELLED'], default: 'ASSIGNED' },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'shift_assignments' }
);

shiftAssignmentSchema.index({ employee: 1, date: 1 }, { unique: true });

export const ShiftAssignment = mongoose.model('ShiftAssignment', shiftAssignmentSchema);
