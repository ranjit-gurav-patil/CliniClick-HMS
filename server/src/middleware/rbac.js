import { ApiError } from './errorHandler.js';

export function requireRoles(...allowedRoles) {
  const normalized = allowedRoles.map((r) => r.toUpperCase());
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
    }
    if (!normalized.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient role privileges for this action', 'FORBIDDEN_ROLE'));
    }
    return next();
  };
}

export function requirePermissions(...requiredPermissions) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
    }
    if (req.user.role === 'SUPERADMIN') {
      return next();
    }
    const granted = new Set(req.permissions || []);
    const hasAll = requiredPermissions.every((perm) => granted.has(perm));
    if (!hasAll) {
      return next(new ApiError(403, 'You do not have permission to perform this action', 'FORBIDDEN_PERMISSION'));
    }
    return next();
  };
}
