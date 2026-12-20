import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    dashboardPath: { type: String, default: '/dashboard' },
    level: { type: Number, default: 10 },
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    permissions: [{ type: String, trim: true, lowercase: true }],
  },
  { timestamps: true, collection: 'roles' }
);

roleSchema.index({ level: -1, isActive: 1 });

export const Role = mongoose.model('Role', roleSchema);
