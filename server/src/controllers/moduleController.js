import { SystemModule } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import {
  listAllModulesWithDependents,
  getActiveModulesForRole,
  toggleModuleStatus,
} from '../services/moduleService.js';
import { recordAudit } from '../services/auditService.js';

export const getActiveModules = asyncHandler(async (req, res) => {
  const modules = await getActiveModulesForRole(req.user.role);
  res.json({ success: true, data: { modules } });
});

export const listModules = asyncHandler(async (_req, res) => {
  const modules = await listAllModulesWithDependents();
  const stats = {
    total: modules.length,
    enabled: modules.filter((m) => m.isEnabled).length,
    disabled: modules.filter((m) => !m.isEnabled).length,
    critical: modules.filter((m) => m.isCritical).length,
  };
  res.json({ success: true, data: { modules, stats } });
});

export const toggleModule = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const { isEnabled } = req.body;

  const updated = await toggleModuleStatus({
    key,
    isEnabled,
    actorId: req.user._id,
  });

  await recordAudit({
    req,
    action: isEnabled ? 'MODULE_ENABLED' : 'MODULE_DISABLED',
    module: 'audit_security',
    resourceType: 'SystemModule',
    resourceId: updated.key,
    summary: `${updated.name} module ${isEnabled ? 'enabled' : 'disabled'} by ${req.user.email}`,
    metadata: { key: updated.key, isEnabled },
  });

  res.json({
    success: true,
    message: `${updated.name} ${isEnabled ? 'enabled' : 'disabled'} successfully`,
    data: { module: updated },
  });
});

export const updateModule = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const mod = await SystemModule.findOne({ key: key.toLowerCase() });
  if (!mod) {
    throw new ApiError(404, `Module "${key}" not found`, 'MODULE_NOT_FOUND');
  }

  if (Array.isArray(req.body.allowedRoles)) {
    const cleaned = Array.from(new Set(req.body.allowedRoles.map((r) => String(r).toUpperCase())));
    if (!cleaned.includes('SUPERADMIN')) cleaned.unshift('SUPERADMIN');
    mod.allowedRoles = cleaned;
  }

  if (req.body.featureFlags && typeof req.body.featureFlags === 'object') {
    for (const [flagKey, flagVal] of Object.entries(req.body.featureFlags)) {
      mod.featureFlags.set(flagKey, Boolean(flagVal));
    }
  }

  if (typeof req.body.description === 'string') {
    mod.description = req.body.description.trim();
  }

  await mod.save();

  await recordAudit({
    req,
    action: 'MODULE_CONFIG_UPDATED',
    module: 'audit_security',
    resourceType: 'SystemModule',
    resourceId: mod.key,
    summary: `Updated configuration for module ${mod.name}`,
    metadata: { key: mod.key, allowedRoles: mod.allowedRoles },
  });

  res.json({
    success: true,
    message: `${mod.name} settings updated`,
    data: { module: mod },
  });
});
