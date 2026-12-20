import { MODULE_REGISTRY } from '../config/moduleRegistry.js';

export const SYSTEM_ROLES = [
  {
    code: 'SUPERADMIN',
    name: 'Super Administrator',
    description: 'Full system-level control over modules, licenses, hospitals, security, and audit trails.',
    dashboardPath: '/superadmin',
    isSystem: true,
    level: 100,
  },
  {
    code: 'HOSPITAL_ADMIN',
    name: 'Hospital Administrator',
    description: 'Full operational control of the hospital including departments, staff, billing, and reports.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 90,
  },
  {
    code: 'DOCTOR',
    name: 'Doctor',
    description: 'Clinical portal for consultations, EMR, prescriptions, lab/radiology orders, and IPD rounds.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 70,
  },
  {
    code: 'NURSE',
    name: 'Nurse',
    description: 'Nursing station for vitals monitoring, medication charts, care plans, and ward tasks.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 60,
  },
  {
    code: 'PHARMACIST',
    name: 'Pharmacist',
    description: 'Pharmacy dispensing, medicine stock, batch/expiry management, and purchase orders.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 60,
  },
  {
    code: 'LAB_TECH',
    name: 'Lab Technician',
    description: 'Laboratory test orders, sample tracking, result entry, and digital report publishing.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 60,
  },
  {
    code: 'RADIOLOGIST',
    name: 'Radiologist',
    description: 'Radiology imaging orders, scheduling, reports, attachments, and sign-off.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 65,
  },
  {
    code: 'ACCOUNTANT',
    name: 'Accountant',
    description: 'Billing, receipts, refunds, financial ledgers, procurement verification, and payroll finance.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 65,
  },
  {
    code: 'HR_MANAGER',
    name: 'HR Manager',
    description: 'Employee lifecycle, attendance, shift rotation, leave approvals, and payroll management.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 65,
  },
  {
    code: 'RECEPTIONIST',
    name: 'Receptionist',
    description: 'Patient registration, appointments, OPD queue tokens, admission desk, and receipts.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 50,
  },
  {
    code: 'STAFF',
    name: 'Hospital Staff',
    description: 'Self-service attendance, shift schedules, leave applications, payslips, and duties.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 30,
  },
  {
    code: 'PATIENT',
    name: 'Patient',
    description: 'Secure patient self-service portal for appointments, prescriptions, reports, and bills.',
    dashboardPath: '/dashboard',
    isSystem: true,
    level: 10,
  },
];

export const ACTIONS = ['view', 'create', 'update', 'delete', 'export', 'approve'];

export function buildAllPermissions() {
  const perms = [
    { code: 'system:manage_modules', module: 'audit_security', action: 'manage_modules', name: 'Manage System Modules' },
    { code: 'system:manage_roles', module: 'audit_security', action: 'manage_roles', name: 'Manage Roles & Permissions' },
    { code: 'system:manage_branding', module: 'hospital_admin', action: 'manage_branding', name: 'Manage Hospital Branding & Logo' },
    { code: 'system:view_health', module: 'audit_security', action: 'view_health', name: 'View System Health & Collections' },
    { code: 'users:view', module: 'hospital_admin', action: 'view', name: 'View Users' },
    { code: 'users:create', module: 'hospital_admin', action: 'create', name: 'Create Users' },
    { code: 'users:update', module: 'hospital_admin', action: 'update', name: 'Update Users' },
    { code: 'users:delete', module: 'hospital_admin', action: 'delete', name: 'Deactivate Users' },
    { code: 'enquiries:manage', module: 'hospital_admin', action: 'manage_enquiries', name: 'Manage Public Enquiries' },
  ];

  for (const mod of MODULE_REGISTRY) {
    for (const action of ACTIONS) {
      perms.push({
        code: `${mod.key}:${action}`,
        module: mod.key,
        action,
        name: `${mod.name} — ${action.toUpperCase()}`,
      });
    }
  }
  return perms;
}

export function getDefaultPermissionsForRole(roleCode) {
  const all = buildAllPermissions().map((p) => p.code);
  if (roleCode === 'SUPERADMIN') return all;

  const grant = (modules, actions = ['view', 'create', 'update']) => {
    const out = [];
    for (const m of modules) {
      for (const a of actions) {
        out.push(`${m}:${a}`);
      }
    }
    return out;
  };

  switch (roleCode) {
    case 'HOSPITAL_ADMIN':
      return Array.from(
        new Set([
          ...all.filter((code) => !code.startsWith('system:manage_modules') && !code.startsWith('system:manage_roles') && !code.startsWith('users:delete')),
        ])
      );
    case 'DOCTOR':
      return [
        ...grant(['patients', 'appointments', 'opd', 'ipd', 'emergency', 'ot', 'documents'], ['view', 'create', 'update']),
        ...grant(['doctors', 'nursing', 'laboratory', 'radiology', 'pharmacy', 'reports'], ['view', 'create']),
        ...grant(['attendance', 'notifications'], ['view', 'create']),
      ];
    case 'NURSE':
      return [
        ...grant(['patients', 'ipd', 'nursing', 'emergency'], ['view', 'create', 'update']),
        ...grant(['opd', 'ot', 'attendance', 'shifts', 'notifications'], ['view']),
      ];
    case 'PHARMACIST':
      return [
        ...grant(['pharmacy', 'inventory'], ['view', 'create', 'update', 'export']),
        ...grant(['patients', 'notifications', 'attendance', 'shifts'], ['view']),
      ];
    case 'LAB_TECH':
      return [
        ...grant(['laboratory'], ['view', 'create', 'update', 'export']),
        ...grant(['patients', 'notifications', 'attendance', 'shifts'], ['view']),
      ];
    case 'RADIOLOGIST':
      return [
        ...grant(['radiology'], ['view', 'create', 'update', 'approve', 'export']),
        ...grant(['patients', 'notifications', 'attendance', 'shifts'], ['view']),
      ];
    case 'ACCOUNTANT':
      return [
        ...grant(['billing', 'reports'], ['view', 'create', 'update', 'export', 'approve']),
        ...grant(['inventory', 'payroll', 'patients', 'notifications'], ['view']),
      ];
    case 'HR_MANAGER':
      return [
        ...grant(['hr', 'attendance', 'shifts', 'payroll'], ['view', 'create', 'update', 'approve', 'export']),
        ...grant(['reports', 'documents', 'notifications'], ['view']),
      ];
    case 'RECEPTIONIST':
      return [
        ...grant(['patients', 'appointments', 'opd', 'emergency'], ['view', 'create', 'update']),
        ...grant(['ipd', 'doctors', 'billing', 'notifications'], ['view', 'create']),
      ];
    case 'STAFF':
      return [
        ...grant(['attendance', 'shifts', 'notifications'], ['view', 'create']),
        ...grant(['hr', 'payroll', 'inventory'], ['view']),
      ];
    case 'PATIENT':
      return [
        ...grant(['appointments'], ['view', 'create', 'update']),
        ...grant(['patients', 'laboratory', 'radiology', 'billing', 'documents', 'notifications'], ['view']),
      ];
    default:
      return [];
  }
}

export const ROLE_DASHBOARD_MAP = Object.fromEntries(
  SYSTEM_ROLES.map((r) => [r.code, r.dashboardPath])
);
