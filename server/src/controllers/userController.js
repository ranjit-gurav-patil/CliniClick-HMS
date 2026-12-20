import bcrypt from 'bcryptjs';
import { User, Role, Hospital, RefreshToken } from '../models/index.js';
import { env } from '../config/env.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination, paginatedResponse } from '../utils/pagination.js';
import { recordAudit } from '../services/auditService.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15, 100);
  const { search = '', role = '', status = '' } = req.query;

  const filter = {};
  if (role) filter.role = String(role).toUpperCase();
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (status === 'locked') filter.lockUntil = { $gt: new Date() };
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { employeeCode: regex }];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: paginatedResponse({ items, total, page, limit }),
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { fullName, email, phone, role, password, mustChangePassword = true, employeeCode = '' } = req.body;

  // Non-superadmin cannot create SUPERADMIN accounts
  if (role === 'SUPERADMIN' && req.user.role !== 'SUPERADMIN') {
    throw new ApiError(403, 'Only Superadmin can create Superadmin accounts', 'FORBIDDEN_ROLE');
  }

  const roleExists = await Role.findOne({ code: role, isActive: true }).lean();
  if (!roleExists) {
    throw new ApiError(400, `Role "${role}" does not exist`, 'INVALID_ROLE');
  }

  const existing = await User.findOne({ email: email.toLowerCase() }).lean();
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists', 'DUPLICATE_EMAIL');
  }

  const primaryHospital = req.user.hospital?._id || (await Hospital.findOne({ isPrimary: true }).select('_id').lean())?._id;
  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

  const created = await User.create({
    fullName,
    email: email.toLowerCase(),
    phone: phone || '',
    role,
    passwordHash,
    hospital: primaryHospital || null,
    employeeCode,
    mustChangePassword: Boolean(mustChangePassword),
    createdBy: req.user._id,
  });

  await recordAudit({
    req,
    action: 'USER_CREATED',
    module: 'hospital_admin',
    resourceType: 'User',
    resourceId: created._id,
    summary: `Created ${role} account for ${created.email}`,
  });

  const safe = created.toObject();
  delete safe.passwordHash;

  res.status(201).json({
    success: true,
    message: 'User account created successfully',
    data: { user: safe },
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const target = await User.findById(id);
  if (!target) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  if (target.role === 'SUPERADMIN' && req.user.role !== 'SUPERADMIN') {
    throw new ApiError(403, 'Only Superadmin can modify a Superadmin account', 'FORBIDDEN_ROLE');
  }

  const { fullName, phone, role, isActive, unlockAccount, mustChangePassword, resetPassword } = req.body;

  if (fullName) target.fullName = fullName.trim();
  if (typeof phone === 'string') target.phone = phone.trim();

  if (role && role !== target.role) {
    if (role === 'SUPERADMIN' && req.user.role !== 'SUPERADMIN') {
      throw new ApiError(403, 'Only Superadmin can assign the SUPERADMIN role', 'FORBIDDEN_ROLE');
    }
    const roleDoc = await Role.findOne({ code: role, isActive: true }).lean();
    if (!roleDoc) {
      throw new ApiError(400, `Role "${role}" does not exist`, 'INVALID_ROLE');
    }
    target.role = role;
  }

  if (typeof isActive === 'boolean') {
    if (target._id.equals(req.user._id) && !isActive) {
      throw new ApiError(400, 'You cannot deactivate your own account', 'SELF_DEACTIVATE_BLOCKED');
    }
    target.isActive = isActive;
    if (!isActive) {
      await RefreshToken.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    }
  }

  if (unlockAccount) {
    target.failedLoginAttempts = 0;
    target.lockUntil = null;
  }

  if (typeof mustChangePassword === 'boolean') {
    target.mustChangePassword = mustChangePassword;
  }

  if (resetPassword) {
    target.passwordHash = await bcrypt.hash(resetPassword, env.bcryptSaltRounds);
    target.mustChangePassword = true;
    target.passwordChangedAt = new Date();
    await RefreshToken.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }

  await target.save();

  await recordAudit({
    req,
    action: 'USER_UPDATED',
    module: 'hospital_admin',
    resourceType: 'User',
    resourceId: target._id,
    summary: `Updated user ${target.email}`,
  });

  const safe = target.toObject();
  delete safe.passwordHash;
  res.json({
    success: true,
    message: 'User updated successfully',
    data: { user: safe },
  });
});

export const deactivateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id === String(req.user._id)) {
    throw new ApiError(400, 'You cannot deactivate your own account', 'SELF_DEACTIVATE_BLOCKED');
  }

  const target = await User.findById(id);
  if (!target) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  target.isActive = false;
  await target.save();
  await RefreshToken.updateMany({ user: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  await recordAudit({
    req,
    action: 'USER_DEACTIVATED',
    module: 'hospital_admin',
    resourceType: 'User',
    resourceId: target._id,
    summary: `Deactivated account ${target.email}`,
  });

  res.json({ success: true, message: 'User account deactivated' });
});
