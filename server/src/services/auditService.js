import { AuditLog } from '../models/index.js';
import { logger } from '../utils/logger.js';

export async function recordAudit({
  req,
  actor = null,
  action,
  module = 'audit_security',
  resourceType = '',
  resourceId = '',
  status = 'SUCCESS',
  summary = '',
  metadata = {},
}) {
  try {
    const user = actor || req?.user || null;
    await AuditLog.create({
      actor: user?._id || null,
      actorEmail: user?.email || metadata?.email || '',
      actorRole: user?.role || '',
      hospital: user?.hospital?._id || user?.hospital || null,
      action,
      module,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      status,
      summary,
      metadata,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (err) {
    logger.warn('Failed to write audit log', { action, message: err.message });
  }
}
