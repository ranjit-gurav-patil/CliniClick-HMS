import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    employeeCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    designation: { type: String, required: true, trim: true },
    employmentType: { type: String, enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'CONSULTANT'], default: 'FULL_TIME' },
    joiningDate: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED'], default: 'ACTIVE', index: true },
    salaryStructure: {
      basic: { type: Number, default: 0 },
      allowances: { type: Number, default: 0 },
      deductions: { type: Number, default: 0 },
    },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
  },
  { timestamps: true, collection: 'employees' }
);

export const Employee = mongoose.model('Employee', employeeSchema);
