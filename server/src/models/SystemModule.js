import mongoose from 'mongoose';

const systemModuleSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['core', 'clinical', 'diagnostics_pharmacy', 'finance', 'workforce', 'operations', 'analytics', 'security'],
      default: 'clinical',
    },
    icon: { type: String, default: 'LayoutGrid' },
    route: { type: String, required: true },
    sortOrder: { type: Number, default: 100 },
    isEnabled: { type: Boolean, default: true, index: true },
    isCritical: { type: Boolean, default: false },
    dependencies: [{ type: String, trim: true }],
    allowedRoles: [{ type: String, trim: true, uppercase: true }],
    features: [{ type: String, trim: true }],
    featureFlags: { type: Map, of: Boolean, default: {} },
    phase: { type: String, default: 'Phase 2' },
    lastToggledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    lastToggledAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'system_modules' }
);

systemModuleSchema.index({ category: 1, sortOrder: 1 });

export const SystemModule = mongoose.model('SystemModule', systemModuleSchema);
