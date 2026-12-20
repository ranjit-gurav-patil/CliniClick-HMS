import { Role, Permission, User } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../services/auditService.js';

export const listRoles = asyncHandler(async (_req, res) => {
  const [roles, counts] = await Promise.all([
    Role.find().sort({ level: -1 }).lean(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  const data = roles.map((r) => ({ ...r, userCount: countMap[r.code] || 0 }));

  res.json({ success: true, data: { roles: data } });
});

export const listPermissions = asyncHandler(async (_req, res) => {
  const permissions = await Permission.find().sort({ module: 1, code: 1 }).lean();
  res.json({ success: true, data: { permissions } });
});

export const updateRolePermissions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { permissions } = req.body;

  if (!Array.isArray(permissions)) {
    throw new ApiError(400, 'permissions must be an array of permission codes', 'VALIDATION_ERROR');
  }

  const role = await Role.findById(id);
  if (!role) {
    throw new ApiError(404, 'Role not found', 'ROLE_NOT_FOUND');
  }

  if (role.code === 'SUPERADMIN') {
    throw new ApiError(409, 'SUPERADMIN retains full system permissions and cannot be restricted.', 'SYSTEM_ROLE_LOCKED');
  }

  const validPerms = await Permission.find({ code: { $in: permissions } }).select('code').lean();
  role.permissions = validPerms.map((p) => p.code);
  await role.save();

  await recordAudit({
    req,
    action: 'ROLE_PERMISSIONS_UPDATED',
    module: 'audit_security',
    resourceType: 'Role',
    resourceId: role.code,
    summary: `Updated ${role.permissions.length} permissions for role ${role.code}`,
  });

  res.json({
    success: true,
    message: `Permissions updated for ${role.name}`,
    data: { role },
  });
});
