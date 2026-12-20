import { User, Role } from '../models/index.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { ApiError, asyncHandler } from './errorHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required', 'AUTH_REQUIRED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token missing', 'AUTH_REQUIRED');
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub)
    .select('-passwordHash')
    .populate('hospital', 'name code branding isActive license')
    .lean();

  if (!user) {
    throw new ApiError(401, 'Account no longer exists', 'AUTH_REQUIRED');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact your administrator.', 'ACCOUNT_DISABLED');
  }

  if (user.lockUntil && new Date(user.lockUntil).getTime() > Date.now()) {
    throw new ApiError(423, 'Account is temporarily locked due to failed login attempts.', 'ACCOUNT_LOCKED');
  }

  const roleDoc = await Role.findOne({ code: user.role, isActive: true }).lean();
  const effectivePermissions = Array.from(
    new Set([...(roleDoc?.permissions || []), ...(user.customPermissions || [])])
  );

  req.user = user;
  req.role = roleDoc;
  req.permissions = effectivePermissions;
  next();
});

export function allowOnlyAfterPasswordChange(req, _res, next) {
  if (req.user?.mustChangePassword) {
    return next(
      new ApiError(
        403,
        'You must change your initial password before accessing this resource.',
        'PASSWORD_CHANGE_REQUIRED'
      )
    );
  }
  return next();
}
