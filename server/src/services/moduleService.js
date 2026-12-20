import { SystemModule } from '../models/index.js';
import { MODULE_MAP } from '../config/moduleRegistry.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function listAllModulesWithDependents() {
  const modules = await SystemModule.find().sort({ sortOrder: 1 }).lean();
  const dependentsMap = {};

  for (const mod of modules) {
    for (const dep of mod.dependencies || []) {
      if (!dependentsMap[dep]) dependentsMap[dep] = [];
      dependentsMap[dep].push({ key: mod.key, name: mod.name, isEnabled: mod.isEnabled });
    }
  }

  return modules.map((mod) => ({
    ...mod,
    dependents: dependentsMap[mod.key] || [],
  }));
}

export async function getActiveModulesForRole(roleCode) {
  const query = { isEnabled: true };
  if (roleCode !== 'SUPERADMIN') {
    query.allowedRoles = roleCode;
  }
  return SystemModule.find(query)
    .select('key name description category icon route sortOrder isEnabled isCritical allowedRoles features featureFlags phase dependencies')
    .sort({ sortOrder: 1 })
    .lean();
}

export async function toggleModuleStatus({ key, isEnabled, actorId }) {
  const modKey = key.toLowerCase();
  const mod = await SystemModule.findOne({ key: modKey });
  if (!mod) {
    throw new ApiError(404, `Module "${modKey}" not found`, 'MODULE_NOT_FOUND');
  }

  if (isEnabled === false) {
    if (mod.isCritical) {
      throw new ApiError(
        409,
        `"${mod.name}" is a critical core module and cannot be disabled.`,
        'CRITICAL_MODULE_LOCKED'
      );
    }

    // Check if any currently enabled module depends on this one
    const activeDependents = await SystemModule.find({
      dependencies: modKey,
      isEnabled: true,
    })
      .select('key name')
      .lean();

    if (activeDependents.length > 0) {
      const names = activeDependents.map((d) => d.name).join(', ');
      throw new ApiError(
        409,
        `Cannot disable "${mod.name}" because active modules depend on it: ${names}. Disable dependent modules first.`,
        'MODULE_HAS_ACTIVE_DEPENDENTS',
        activeDependents.map((d) => ({ field: d.key, message: `Depends on ${mod.name}` }))
      );
    }
  } else {
    // When enabling, ensure all declared dependencies are enabled
    const deps = mod.dependencies || MODULE_MAP.get(modKey)?.dependencies || [];
    if (deps.length > 0) {
      const disabledDeps = await SystemModule.find({
        key: { $in: deps },
        isEnabled: false,
      })
        .select('key name')
        .lean();

      if (disabledDeps.length > 0) {
        const names = disabledDeps.map((d) => d.name).join(', ');
        throw new ApiError(
          409,
          `Cannot enable "${mod.name}" because required dependencies are disabled: ${names}. Enable them first.`,
          'MODULE_DEPENDENCIES_DISABLED',
          disabledDeps.map((d) => ({ field: d.key, message: `Required by ${mod.name}` }))
        );
      }
    }
  }

  mod.isEnabled = Boolean(isEnabled);
  mod.lastToggledBy = actorId || null;
  mod.lastToggledAt = new Date();
  await mod.save();

  return mod.toObject();
}
