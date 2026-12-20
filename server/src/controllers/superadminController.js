import * as Models from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getSystemHealthReport } from '../services/healthService.js';
import { recordAudit } from '../services/auditService.js';

export const getSuperadminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    lockedUsers,
    totalModules,
    enabledModules,
    totalRoles,
    pendingEnquiries,
    recentAudits,
    roleBreakdown,
    hospital,
    patientCount,
    doctorCount,
    employeeCount,
    appointmentCount,
  ] = await Promise.all([
    Models.User.countDocuments(),
    Models.User.countDocuments({ isActive: true }),
    Models.User.countDocuments({ lockUntil: { $gt: new Date() } }),
    Models.SystemModule.countDocuments(),
    Models.SystemModule.countDocuments({ isEnabled: true }),
    Models.Role.countDocuments({ isActive: true }),
    Models.Enquiry.countDocuments({ status: 'NEW' }),
    Models.AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    Models.User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Models.Hospital.findOne({ isPrimary: true }).select('name code branding license type').lean(),
    Models.Patient.countDocuments(),
    Models.Doctor.countDocuments(),
    Models.Employee.countDocuments(),
    Models.Appointment.countDocuments(),
  ]);

  const moduleCategoryBreakdown = await Models.SystemModule.aggregate([
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        enabled: { $sum: { $cond: ['$isEnabled', 1, 0] } },
      },
    },
    { $sort: { total: -1 } },
  ]);

  res.json({
    success: true,
    data: {
      kpis: {
        totalUsers,
        activeUsers,
        lockedUsers,
        totalModules,
        enabledModules,
        disabledModules: totalModules - enabledModules,
        totalRoles,
        pendingEnquiries,
        patientCount,
        doctorCount,
        employeeCount,
        appointmentCount,
      },
      roleBreakdown: roleBreakdown.map((r) => ({ role: r._id, count: r.count })),
      moduleCategoryBreakdown: moduleCategoryBreakdown.map((m) => ({
        category: m._id,
        total: m.total,
        enabled: m.enabled,
      })),
      hospital,
      recentAudits,
    },
  });
});

export const getDetailedHealth = asyncHandler(async (_req, res) => {
  const report = await getSystemHealthReport();
  res.json({ success: true, data: report });
});

export const syncAllIndexes = asyncHandler(async (req, res) => {
  const results = [];
  for (const [name, Model] of Object.entries(Models)) {
    if (typeof Model?.syncIndexes === 'function') {
      try {
        await Model.init();
        results.push({ model: name, status: 'ok' });
      } catch (err) {
        results.push({ model: name, status: 'error', message: err.message });
      }
    }
  }

  await recordAudit({
    req,
    action: 'DB_INDEXES_SYNCED',
    module: 'audit_security',
    summary: `Synchronized indexes across ${results.length} collections`,
  });

  res.json({
    success: true,
    message: `Verified indexes across ${results.length} collections`,
    data: { results },
  });
});
