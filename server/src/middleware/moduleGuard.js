import { SystemModule } from '../models/index.js';
import { ApiError, asyncHandler } from './errorHandler.js';

/**
 * Enforces that a module is enabled in SystemModule before any route handler runs.
 * Preserves all existing data while blocking disabled module APIs server-side.
 */
export function requireModule(moduleKey) {
  const key = moduleKey.toLowerCase();
  return asyncHandler(async (req, _res, next) => {
    const mod = await SystemModule.findOne({ key }).select('key name isEnabled allowedRoles').lean();
    if (!mod) {
      throw new ApiError(404, `Module "${key}" is not registered`, 'MODULE_NOT_FOUND');
    }
    if (!mod.isEnabled) {
      throw new ApiError(
        403,
        `The "${mod.name}" module is currently disabled by your system administrator.`,
        'MODULE_DISABLED'
      );
    }
    if (req.user && req.user.role !== 'SUPERADMIN' && mod.allowedRoles?.length) {
      if (!mod.allowedRoles.includes(req.user.role)) {
        throw new ApiError(
          403,
          `Your role (${req.user.role}) does not have access to "${mod.name}".`,
          'MODULE_ROLE_RESTRICTED'
        );
      }
    }
    req.activeModule = mod;
    next();
  });
}
