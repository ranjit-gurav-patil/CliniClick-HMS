export const ROLE_LABELS = {
  SUPERADMIN: 'Super Admin',
  HOSPITAL_ADMIN: 'Hospital Admin',
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  PHARMACIST: 'Pharmacist',
  LAB_TECH: 'Lab Technician',
  RADIOLOGIST: 'Radiologist',
  ACCOUNTANT: 'Accountant',
  HR_MANAGER: 'HR Manager',
  RECEPTIONIST: 'Receptionist',
  STAFF: 'Hospital Staff',
  PATIENT: 'Patient',
};

export const ROLE_BADGE_TONES = {
  SUPERADMIN: 'purple',
  HOSPITAL_ADMIN: 'teal',
  DOCTOR: 'sky',
  NURSE: 'emerald',
  PHARMACIST: 'amber',
  LAB_TECH: 'indigo',
  RADIOLOGIST: 'cyan',
  ACCOUNTANT: 'emerald',
  HR_MANAGER: 'rose',
  RECEPTIONIST: 'slate',
  STAFF: 'slate',
  PATIENT: 'sky',
};

export function getHomePathForRole(role) {
  if (role === 'SUPERADMIN') return '/superadmin';
  return '/dashboard';
}
