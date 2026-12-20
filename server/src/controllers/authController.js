import bcrypt from 'bcryptjs';
import { User, Role, RefreshToken, Hospital } from '../models/index.js';
import { env } from '../config/env.js';
import { ROLE_DASHBOARD_MAP } from '../constants/roles.js';
import {
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  getRefreshCookieOptions,
} from '../utils/tokens.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../services/auditService.js';
import { getActiveModulesForRole } from '../services/moduleService.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    employeeCode: user.employeeCode,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    mustChangePassword: Boolean(user.mustChangePassword),
    lastLoginAt: user.lastLoginAt,
    hospital: user.hospital
      ? {
          id: user.hospital._id || user.hospital,
          name: user.hospital.name,
          code: user.hospital.code,
          branding: user.hospital.branding,
        }
      : null,
    dashboardPath: ROLE_DASHBOARD_MAP[user.role] || '/dashboard',
  };
}

async function issueTokenPair(user, req, res) {
  const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
  const { token: refreshToken, jti } = signRefreshToken({ sub: user._id.toString() });
  const decoded = verifyRefreshToken(refreshToken);

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    jti,
    expiresAt: new Date(decoded.exp * 1000),
    ipAddress: req.ip || '',
    userAgent: req.headers['user-agent'] || '',
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  return accessToken;
}

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() })
    .select('+passwordHash')
    .populate('hospital', 'name code branding isActive license');

  if (!user) {
    await recordAudit({
      req,
      action: 'LOGIN_FAILED',
      module: 'audit_security',
      status: 'FAILED',
      summary: `Failed login attempt for unknown email ${email}`,
      metadata: { email },
    });
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Contact your administrator.', 'ACCOUNT_DISABLED');
  }

  if (user.isLocked()) {
    const minsLeft = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    await recordAudit({
      req,
      actor: user,
      action: 'LOGIN_BLOCKED_LOCKED',
      module: 'audit_security',
      status: 'WARNING',
      summary: `Blocked login for locked account ${user.email}`,
    });
    throw new ApiError(423, `Account temporarily locked. Try again in ${minsLeft} minute(s).`, 'ACCOUNT_LOCKED');
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= env.maxFailedLoginAttempts) {
      user.lockUntil = new Date(Date.now() + env.accountLockMinutes * 60 * 1000);
    }
    await user.save();

    await recordAudit({
      req,
      actor: user,
      action: 'LOGIN_FAILED',
      module: 'audit_security',
      status: 'FAILED',
      summary: `Invalid password attempt (${user.failedLoginAttempts}/${env.maxFailedLoginAttempts}) for ${user.email}`,
    });

    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip || '';
  await user.save();

  const roleDoc = await Role.findOne({ code: user.role }).lean();
  const permissions = Array.from(new Set([...(roleDoc?.permissions || []), ...(user.customPermissions || [])]));
  const activeModules = await getActiveModulesForRole(user.role);
  const accessToken = await issueTokenPair(user, req, res);

  await recordAudit({
    req,
    actor: user,
    action: 'LOGIN_SUCCESS',
    module: 'audit_security',
    status: 'SUCCESS',
    summary: `${user.fullName} (${user.role}) signed in`,
  });

  res.json({
    success: true,
    message: 'Signed in successfully',
    data: {
      accessToken,
      user: sanitizeUser(user),
      permissions,
      modules: activeModules,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawToken) {
    throw new ApiError(401, 'Refresh token missing', 'REFRESH_REQUIRED');
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawToken);
  } catch {
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
    throw new ApiError(401, 'Refresh session expired. Please sign in again.', 'REFRESH_EXPIRED');
  }

  const tokenHash = hashToken(rawToken);
  const stored = await RefreshToken.findOne({ tokenHash });
  if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
    throw new ApiError(401, 'Refresh session is no longer valid', 'REFRESH_INVALID');
  }

  const user = await User.findById(payload.sub).populate('hospital', 'name code branding isActive license');
  if (!user || !user.isActive) {
    stored.revokedAt = new Date();
    await stored.save();
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
    throw new ApiError(401, 'Account unavailable', 'ACCOUNT_DISABLED');
  }

  // Rotate refresh token
  const { token: newRefresh, jti: newJti } = signRefreshToken({ sub: user._id.toString() });
  const newDecoded = verifyRefreshToken(newRefresh);
  const newHash = hashToken(newRefresh);

  stored.revokedAt = new Date();
  stored.replacedByHash = newHash;
  await stored.save();

  await RefreshToken.create({
    user: user._id,
    tokenHash: newHash,
    jti: newJti,
    expiresAt: new Date(newDecoded.exp * 1000),
    ipAddress: req.ip || '',
    userAgent: req.headers['user-agent'] || '',
  });

  const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role });
  res.cookie(REFRESH_COOKIE_NAME, newRefresh, getRefreshCookieOptions());

  const roleDoc = await Role.findOne({ code: user.role }).lean();
  const permissions = Array.from(new Set([...(roleDoc?.permissions || []), ...(user.customPermissions || [])]));
  const activeModules = await getActiveModulesForRole(user.role);

  res.json({
    success: true,
    data: {
      accessToken,
      user: sanitizeUser(user),
      permissions,
      modules: activeModules,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawToken) {
    await RefreshToken.updateOne(
      { tokenHash: hashToken(rawToken), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());

  if (req.user) {
    await recordAudit({
      req,
      action: 'LOGOUT',
      module: 'audit_security',
      summary: `${req.user.email} signed out`,
    });
  }

  res.json({ success: true, message: 'Signed out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  const activeModules = await getActiveModulesForRole(req.user.role);
  const hospital = req.user.hospital || (await Hospital.findOne({ isPrimary: true }).select('name code branding').lean());

  res.json({
    success: true,
    data: {
      user: sanitizeUser({ ...req.user, hospital }),
      permissions: req.permissions,
      modules: activeModules,
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must differ from current password', 'PASSWORD_UNCHANGED');
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date();
  await user.save();

  // Revoke all previous refresh tokens
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  // Issue fresh token pair so current session stays authenticated smoothly
  const accessToken = await issueTokenPair(user, req, res);

  await recordAudit({
    req,
    actor: user,
    action: 'PASSWORD_CHANGED',
    module: 'audit_security',
    summary: `${user.email} updated their password`,
  });

  res.json({
    success: true,
    message: 'Password updated successfully',
    data: {
      accessToken,
      mustChangePassword: false,
    },
  });
});
