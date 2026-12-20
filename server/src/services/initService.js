import bcrypt from 'bcryptjs';
import * as Models from '../models/index.js';
import { MODULE_REGISTRY } from '../config/moduleRegistry.js';
import { SYSTEM_ROLES, buildAllPermissions, getDefaultPermissionsForRole } from '../constants/roles.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Safe, idempotent database initializer.
 * - Creates all collections registered in Mongoose so they appear in MongoDB Compass.
 * - Syncs indexes across every model.
 * - Seeds/updates system modules without overwriting admin enable/disable choices.
 * - Seeds permissions, 12 system roles, default hospital profile, and initial Superadmin.
 */
export async function initializeDatabase({ syncAllIndexes = true } = {}) {
  const summary = {
    collectionsEnsured: 0,
    modulesSynced: 0,
    permissionsSynced: 0,
    rolesSynced: 0,
    hospitalCreated: false,
    superadminCreated: false,
    superadminStatus: 'exists',
  };

  // 1. Ensure all model collections exist in MongoDB Compass
  const modelList = Object.values(Models);
  for (const Model of modelList) {
    if (typeof Model?.createCollection === 'function') {
      try {
        await Model.createCollection();
      } catch (err) {
        // NamespaceExists (48) is harmless
        if (err.code !== 48) {
          logger.warn(`Collection init note for ${Model.collection.name}`, { message: err.message });
        }
      }
      summary.collectionsEnsured += 1;
    }
  }

  // 2. Sync indexes if requested
  if (syncAllIndexes) {
    for (const Model of modelList) {
      if (typeof Model?.init === 'function') {
        await Model.init();
      }
    }
  }

  // 3. Upsert System Modules (preserve existing isEnabled / allowedRoles toggles!)
  for (const def of MODULE_REGISTRY) {
    const defaultFlags = Object.fromEntries((def.features || []).map((f) => [f, true]));
    await Models.SystemModule.updateOne(
      { key: def.key },
      {
        $setOnInsert: {
          key: def.key,
          isEnabled: def.enabledByDefault,
          allowedRoles: def.allowedRoles,
          featureFlags: defaultFlags,
        },
        $set: {
          name: def.name,
          description: def.description,
          category: def.category,
          icon: def.icon,
          route: def.route,
          sortOrder: def.sortOrder,
          isCritical: def.isCritical,
          dependencies: def.dependencies,
          features: def.features,
          phase: def.phase,
        },
      },
      { upsert: true }
    );
    summary.modulesSynced += 1;
  }

  // 4. Upsert Granular Permissions
  const allPermissions = buildAllPermissions();
  for (const perm of allPermissions) {
    await Models.Permission.updateOne(
      { code: perm.code },
      { $set: perm },
      { upsert: true }
    );
    summary.permissionsSynced += 1;
  }

  // 5. Upsert System Roles (preserve custom permission edits on existing roles)
  for (const roleDef of SYSTEM_ROLES) {
    await Models.Role.updateOne(
      { code: roleDef.code },
      {
        $setOnInsert: {
          code: roleDef.code,
          permissions: getDefaultPermissionsForRole(roleDef.code),
        },
        $set: {
          name: roleDef.name,
          description: roleDef.description,
          dashboardPath: roleDef.dashboardPath,
          level: roleDef.level,
          isSystem: roleDef.isSystem,
        },
      },
      { upsert: true }
    );
    summary.rolesSynced += 1;
  }

  // Ensure SUPERADMIN always holds all permissions including newly added ones
  await Models.Role.updateOne(
    { code: 'SUPERADMIN' },
    { $set: { permissions: allPermissions.map((p) => p.code) } }
  );

  // 6. Ensure Primary Hospital Record exists
  let hospital = await Models.Hospital.findOne({ isPrimary: true });
  if (!hospital) {
    hospital = await Models.Hospital.findOne({ code: env.defaultHospital.code });
  }
  if (!hospital) {
    hospital = await Models.Hospital.create({
      name: env.defaultHospital.name,
      code: env.defaultHospital.code,
      isPrimary: true,
      branding: {
        displayName: env.defaultHospital.name,
        tagline: 'Enterprise Healthcare Operations',
        primaryColor: '#0f766e',
        accentColor: '#0891b2',
      },
      license: {
        plan: 'ENTERPRISE',
        status: 'ACTIVE',
        maxUsers: 500,
      },
    });
    summary.hospitalCreated = true;
  }

  // 7. Bootstrap default HospitalSetting entries
  const defaultSettings = [
    { category: 'SECURITY', key: 'password_min_length', value: 8, description: 'Minimum user password length' },
    { category: 'SECURITY', key: 'session_timeout_minutes', value: 15, description: 'Access token lifetime in minutes' },
    { category: 'SECURITY', key: 'require_mfa_admins', value: false, description: 'Placeholder for MFA enforcement policy' },
    { category: 'GENERAL', key: 'date_format', value: 'DD/MM/YYYY', description: 'Display date format' },
    { category: 'GENERAL', key: 'currency_symbol', value: '₹', description: 'Default billing currency symbol' },
    { category: 'CLINICAL', key: 'mrn_prefix', value: hospital.code, description: 'Prefix for generated patient MRNs' },
  ];

  for (const s of defaultSettings) {
    await Models.HospitalSetting.updateOne(
      { hospital: hospital._id, key: s.key },
      { $setOnInsert: { hospital: hospital._id, ...s } },
      { upsert: true }
    );
  }

  // 8. Seed initial Superadmin ONLY when no SUPERADMIN exists and password is provided via env
  const existingSuperadmin = await Models.User.findOne({ role: 'SUPERADMIN' }).select('_id email');
  if (!existingSuperadmin) {
    const { email, password, name } = env.initialSuperadmin;
    const passwordReady = password && !password.startsWith('<') && password.length >= 8;

    if (!email || !passwordReady) {
      summary.superadminStatus = 'skipped_missing_env';
      logger.warn(
        'No SUPERADMIN exists yet. Set INITIAL_SUPERADMIN_EMAIL and INITIAL_SUPERADMIN_PASSWORD (min 8 chars) in server/.env and re-run "npm run db:init".'
      );
    } else {
      const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
      await Models.User.create({
        fullName: name,
        email,
        passwordHash,
        role: 'SUPERADMIN',
        hospital: hospital._id,
        isActive: true,
        mustChangePassword: true,
      });
      summary.superadminCreated = true;
      summary.superadminStatus = 'created';
      logger.info(`Initial SUPERADMIN account created for ${email} (password change required on first login).`);
    }
  }

  logger.info('Database initialization complete', summary);
  return summary;
}
