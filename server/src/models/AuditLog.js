import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorEmail: { type: String, trim: true, lowercase: true, default: '' },
    actorRole: { type: String, trim: true, uppercase: true, default: '' },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', default: null, index: true },
    action: { type: String, required: true, trim: true, index: true },
    module: { type: String, default: 'audit_security', trim: true, index: true },
    resourceType: { type: String, trim: true, default: '' },
    resourceId: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['SUCCESS', 'FAILED', 'WARNING'], default: 'SUCCESS', index: true },
    summary: { type: String, trim: true, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: true, collection: 'audit_logs' }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ module: 1, action: 1, createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
