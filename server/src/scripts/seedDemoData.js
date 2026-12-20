import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { initializeDatabase } from '../services/initService.js';
import * as Models from '../models/index.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Safe, idempotent sample data seeder for client hospital demonstrations.
 * Refuses to run when NODE_ENV === 'production'.
 * Never overwrites an existing SUPERADMIN account or deletes existing records.
 */
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'DysonCare@2026';

const DEMO_USERS = [
  { fullName: 'Dr. Ananya Kulkarni', email: 'admin@dysoncare.in', role: 'HOSPITAL_ADMIN', phone: '+91 98201 10001', employeeCode: 'EMP-1001' },
  { fullName: 'Dr. Vikram Deshmukh', email: 'dr.vikram@dysoncare.in', role: 'DOCTOR', phone: '+91 98201 10002', employeeCode: 'DOC-2001' },
  { fullName: 'Dr. Meera Nair', email: 'dr.meera@dysoncare.in', role: 'DOCTOR', phone: '+91 98201 10003', employeeCode: 'DOC-2002' },
  { fullName: 'Dr. Rohan Joshi', email: 'dr.rohan@dysoncare.in', role: 'DOCTOR', phone: '+91 98201 10004', employeeCode: 'DOC-2003' },
  { fullName: 'Sister Priya Pawar', email: 'nurse@dysoncare.in', role: 'NURSE', phone: '+91 98201 10005', employeeCode: 'NUR-3001' },
  { fullName: 'Neha Sharma', email: 'reception@dysoncare.in', role: 'RECEPTIONIST', phone: '+91 98201 10006', employeeCode: 'REC-4001' },
  { fullName: 'Siddharth Verma', email: 'pharmacy@dysoncare.in', role: 'PHARMACIST', phone: '+91 98201 10007', employeeCode: 'PHR-5001' },
  { fullName: 'Kiran Patil', email: 'lab@dysoncare.in', role: 'LAB_TECH', phone: '+91 98201 10008', employeeCode: 'LAB-6001' },
  { fullName: 'Dr. Arvind Menon', email: 'radiology@dysoncare.in', role: 'RADIOLOGIST', phone: '+91 98201 10009', employeeCode: 'RAD-7001' },
  { fullName: 'Suresh Iyer', email: 'accounts@dysoncare.in', role: 'ACCOUNTANT', phone: '+91 98201 10010', employeeCode: 'ACC-8001' },
  { fullName: 'Kavita Rao', email: 'hr@dysoncare.in', role: 'HR_MANAGER', phone: '+91 98201 10011', employeeCode: 'HRM-9001' },
  { fullName: 'Amit More', email: 'staff@dysoncare.in', role: 'STAFF', phone: '+91 98201 10012', employeeCode: 'STF-9101' },
  { fullName: 'Rahul Mehta', email: 'patient@dysoncare.in', role: 'PATIENT', phone: '+91 98202 20001', employeeCode: '' },
];

async function upsertUser(def, hospitalId, passwordHash) {
  let user = await Models.User.findOne({ email: def.email });
  if (!user) {
    user = await Models.User.create({
      fullName: def.fullName,
      email: def.email,
      phone: def.phone,
      role: def.role,
      passwordHash,
      hospital: hospitalId,
      employeeCode: def.employeeCode,
      isActive: true,
      mustChangePassword: false, // Ready for doctor walkthrough without blocking prompt
    });
  }
  return user;
}

async function run() {
  if (env.isProduction) {
    logger.error('Refusing to seed demo data when NODE_ENV=production.');
    process.exit(1);
  }

  await connectDatabase();
  await initializeDatabase({ syncAllIndexes: true });

  const hospital = await Models.Hospital.findOne({ isPrimary: true });
  if (!hospital) throw new Error('Primary hospital record not found.');

  // Enrich hospital profile with realistic details if blank
  if (!hospital.contact?.phone) {
    hospital.name = hospital.name || 'Dysonway Care Hospital';
    hospital.contact = {
      email: 'care@dysoncare.in',
      phone: '+91 20 6789 4000',
      emergencyPhone: '+91 20 6789 4911',
      website: 'https://dysoncare.in',
    };
    hospital.address = {
      line1: '14 Wellness Avenue, Baner Road',
      line2: 'Near Medical Square',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      postalCode: '411045',
    };
    hospital.registrationNumber = 'MH-HOSP-2026-4418';
    hospital.branding.tagline = 'Compassionate Multi-Specialty Care';
    await hospital.save();
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, env.bcryptSaltRounds);

  // 1. Departments
  const deptDefs = [
    { code: 'CARD', name: 'Cardiology', type: 'CLINICAL', location: 'Block A · Floor 2', description: 'Heart & vascular outpatient and inpatient care.' },
    { code: 'GENM', name: 'General Medicine', type: 'CLINICAL', location: 'Block A · Floor 1', description: 'Primary consultations, fever clinic & chronic care.' },
    { code: 'ORTH', name: 'Orthopedics', type: 'CLINICAL', location: 'Block B · Floor 2', description: 'Joint care, trauma & physiotherapy coordination.' },
    { code: 'PEDI', name: 'Pediatrics', type: 'CLINICAL', location: 'Block B · Floor 1', description: 'Child health, immunizations & neonatal care.' },
    { code: 'DIAG', name: 'Pathology & Lab', type: 'DIAGNOSTIC', location: 'Ground Floor · East Wing', description: 'Clinical blood work, biochemistry & microbiology.' },
    { code: 'RADI', name: 'Radiology & Imaging', type: 'DIAGNOSTIC', location: 'Ground Floor · West Wing', description: 'Digital X-Ray, Ultrasound, CT & MRI.' },
    { code: 'PHAR', name: 'Pharmacy', type: 'PHARMACY', location: 'Ground Floor · Main Lobby', description: '24x7 dispensing & medicine inventory.' },
    { code: 'EMER', name: 'Emergency & Trauma', type: 'EMERGENCY', location: 'Ground Floor · Gate 2', description: 'Round-the-clock triage and critical stabilization.' },
  ];

  const depts = {};
  for (const d of deptDefs) {
    depts[d.code] = await Models.Department.findOneAndUpdate(
      { hospital: hospital._id, code: d.code },
      { $setOnInsert: { hospital: hospital._id, ...d } },
      { upsert: true, new: true }
    );
  }

  // 2. Demo Login Accounts
  const users = {};
  for (const def of DEMO_USERS) {
    users[def.email] = await upsertUser(def, hospital._id, passwordHash);
  }

  // 3. Doctors
  const doctorDefs = [
    {
      email: 'dr.vikram@dysoncare.in',
      dept: 'CARD',
      registrationNumber: 'MMC-2014-88211',
      specialization: 'Interventional Cardiology',
      qualifications: ['MBBS', 'MD (Medicine)', 'DM (Cardiology)'],
      experienceYears: 12,
      consultationFee: 1000,
      bio: 'Specializes in preventive cardiology, hypertension, and cardiac rehabilitation.',
    },
    {
      email: 'dr.meera@dysoncare.in',
      dept: 'GENM',
      registrationNumber: 'MMC-2017-55409',
      specialization: 'Internal Medicine',
      qualifications: ['MBBS', 'MD (General Medicine)'],
      experienceYears: 9,
      consultationFee: 600,
      bio: 'Focused on diabetes management, thyroid disorders, and adult preventive care.',
    },
    {
      email: 'dr.rohan@dysoncare.in',
      dept: 'ORTH',
      registrationNumber: 'MMC-2016-61240',
      specialization: 'Orthopedics & Joint Care',
      qualifications: ['MBBS', 'MS (Orthopedics)'],
      experienceYears: 10,
      consultationFee: 800,
      bio: 'Sports injuries, fracture care, and knee/hip replacement counseling.',
    },
  ];

  const doctors = [];
  for (const dd of doctorDefs) {
    const doc = await Models.Doctor.findOneAndUpdate(
      { user: users[dd.email]._id },
      {
        $setOnInsert: {
          hospital: hospital._id,
          user: users[dd.email]._id,
          department: depts[dd.dept]._id,
          registrationNumber: dd.registrationNumber,
          specialization: dd.specialization,
          qualifications: dd.qualifications,
          experienceYears: dd.experienceYears,
          consultationFee: dd.consultationFee,
          bio: dd.bio,
          isAvailable: true,
          availability: [
            { dayOfWeek: 1, startTime: '09:30', endTime: '13:30', slotDurationMinutes: 15 },
            { dayOfWeek: 2, startTime: '09:30', endTime: '13:30', slotDurationMinutes: 15 },
            { dayOfWeek: 3, startTime: '10:00', endTime: '16:00', slotDurationMinutes: 15 },
            { dayOfWeek: 4, startTime: '09:30', endTime: '13:30', slotDurationMinutes: 15 },
            { dayOfWeek: 5, startTime: '10:00', endTime: '15:00', slotDurationMinutes: 15 },
          ],
        },
      },
      { upsert: true, new: true }
    );
    doctors.push(doc);
  }

  // 4. Employees (HR)
  const employeeDefs = [
    { email: 'admin@dysoncare.in', code: 'EMP-1001', name: 'Dr. Ananya Kulkarni', designation: 'Medical Director', dept: 'GENM', basic: 120000, allowances: 35000, deductions: 12000 },
    { email: 'nurse@dysoncare.in', code: 'NUR-3001', name: 'Sister Priya Pawar', designation: 'Senior Nursing Officer', dept: 'EMER', basic: 42000, allowances: 10000, deductions: 3500 },
    { email: 'reception@dysoncare.in', code: 'REC-4001', name: 'Neha Sharma', designation: 'Front Desk Coordinator', dept: 'GENM', basic: 28000, allowances: 6000, deductions: 2200 },
    { email: 'pharmacy@dysoncare.in', code: 'PHR-5001', name: 'Siddharth Verma', designation: 'Chief Pharmacist', dept: 'PHAR', basic: 45000, allowances: 9000, deductions: 3800 },
    { email: 'lab@dysoncare.in', code: 'LAB-6001', name: 'Kiran Patil', designation: 'Senior Lab Technician', dept: 'DIAG', basic: 36000, allowances: 8000, deductions: 3000 },
    { email: 'accounts@dysoncare.in', code: 'ACC-8001', name: 'Suresh Iyer', designation: 'Accounts Manager', dept: 'GENM', basic: 58000, allowances: 12000, deductions: 5000 },
    { email: 'hr@dysoncare.in', code: 'HRM-9001', name: 'Kavita Rao', designation: 'HR Manager', dept: 'GENM', basic: 55000, allowances: 11000, deductions: 4500 },
    { email: 'staff@dysoncare.in', code: 'STF-9101', name: 'Amit More', designation: 'Ward Assistant', dept: 'ORTH', basic: 20000, allowances: 4000, deductions: 1500 },
  ];

  const employees = [];
  for (const e of employeeDefs) {
    const emp = await Models.Employee.findOneAndUpdate(
      { employeeCode: e.code },
      {
        $setOnInsert: {
          hospital: hospital._id,
          user: users[e.email]._id,
          employeeCode: e.code,
          fullName: e.name,
          department: depts[e.dept]._id,
          designation: e.designation,
          employmentType: 'FULL_TIME',
          joiningDate: new Date('2025-04-01'),
          status: 'ACTIVE',
          salaryStructure: { basic: e.basic, allowances: e.allowances, deductions: e.deductions },
          phone: users[e.email].phone,
          email: e.email,
        },
      },
      { upsert: true, new: true }
    );
    employees.push(emp);
  }

  // 5. Patients
  const patientDefs = [
    {
      mrn: 'DCH-2026-0001',
      user: users['patient@dysoncare.in']._id,
      firstName: 'Rahul',
      lastName: 'Mehta',
      gender: 'MALE',
      dateOfBirth: new Date('1988-06-14'),
      bloodGroup: 'B+',
      phone: '+91 98202 20001',
      email: 'patient@dysoncare.in',
      address: 'Kothrud, Pune',
      emergencyContact: { name: 'Sneha Mehta', relation: 'Spouse', phone: '+91 98202 20011' },
      allergies: ['Penicillin'],
      chronicConditions: ['Mild Hypertension'],
      consentGiven: true,
    },
    {
      mrn: 'DCH-2026-0002',
      firstName: 'Sunita',
      lastName: 'Desai',
      gender: 'FEMALE',
      dateOfBirth: new Date('1975-02-22'),
      bloodGroup: 'O+',
      phone: '+91 98202 20002',
      email: 'sunita.desai@example.com',
      address: 'Aundh, Pune',
      emergencyContact: { name: 'Mahesh Desai', relation: 'Husband', phone: '+91 98202 20012' },
      allergies: [],
      chronicConditions: ['Type 2 Diabetes'],
      consentGiven: true,
    },
    {
      mrn: 'DCH-2026-0003',
      firstName: 'Arjun',
      lastName: 'Kadam',
      gender: 'MALE',
      dateOfBirth: new Date('1994-11-05'),
      bloodGroup: 'A+',
      phone: '+91 98202 20003',
      email: 'arjun.kadam@example.com',
      address: 'Wakad, Pune',
      emergencyContact: { name: 'Vijay Kadam', relation: 'Father', phone: '+91 98202 20013' },
      allergies: ['Sulfa drugs'],
      chronicConditions: [],
      consentGiven: true,
    },
    {
      mrn: 'DCH-2026-0004',
      firstName: 'Fatima',
      lastName: 'Shaikh',
      gender: 'FEMALE',
      dateOfBirth: new Date('1991-08-30'),
      bloodGroup: 'AB+',
      phone: '+91 98202 20004',
      email: 'fatima.shaikh@example.com',
      address: 'Shivajinagar, Pune',
      emergencyContact: { name: 'Imran Shaikh', relation: 'Brother', phone: '+91 98202 20014' },
      allergies: [],
      chronicConditions: ['Hypothyroidism'],
      consentGiven: true,
    },
    {
      mrn: 'DCH-2026-0005',
      firstName: 'Devendra',
      lastName: 'Kulkarni',
      gender: 'MALE',
      dateOfBirth: new Date('1960-03-19'),
      bloodGroup: 'O-',
      phone: '+91 98202 20005',
      email: 'dev.kulkarni@example.com',
      address: 'Baner, Pune',
      emergencyContact: { name: 'Rutuja Kulkarni', relation: 'Daughter', phone: '+91 98202 20015' },
      allergies: ['Aspirin'],
      chronicConditions: ['Coronary Artery Disease', 'Hypertension'],
      consentGiven: true,
    },
    {
      mrn: 'DCH-2026-0006',
      firstName: 'Aarav',
      lastName: 'Chavan',
      gender: 'MALE',
      dateOfBirth: new Date('2017-01-12'),
      bloodGroup: 'B+',
      phone: '+91 98202 20006',
      email: 'parents.aarav@example.com',
      address: 'Hinjewadi, Pune',
      emergencyContact: { name: 'Pooja Chavan', relation: 'Mother', phone: '+91 98202 20016' },
      allergies: [],
      chronicConditions: [],
      consentGiven: true,
    },
  ];

  const patients = [];
  for (const p of patientDefs) {
    const pt = await Models.Patient.findOneAndUpdate(
      { mrn: p.mrn },
      { $setOnInsert: { hospital: hospital._id, ...p } },
      { upsert: true, new: true }
    );
    patients.push(pt);
  }

  // 6. Appointments & OPD Queue
  const existingAppts = await Models.Appointment.countDocuments();
  if (existingAppts === 0) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 86400000);

    await Models.Appointment.insertMany([
      { hospital: hospital._id, patient: patients[0]._id, doctor: doctors[0]._id, department: depts.CARD._id, appointmentDate: today, slotTime: '10:00 AM', tokenNumber: 1, type: 'OPD', status: 'CHECKED_IN', reason: 'Routine BP check & ECG review', source: 'ONLINE', bookedBy: users['patient@dysoncare.in']._id },
      { hospital: hospital._id, patient: patients[1]._id, doctor: doctors[1]._id, department: depts.GENM._id, appointmentDate: today, slotTime: '10:15 AM', tokenNumber: 2, type: 'FOLLOW_UP', status: 'IN_CONSULTATION', reason: 'Diabetes HbA1c follow-up', source: 'RECEPTION', bookedBy: users['reception@dysoncare.in']._id },
      { hospital: hospital._id, patient: patients[2]._id, doctor: doctors[2]._id, department: depts.ORTH._id, appointmentDate: today, slotTime: '11:00 AM', tokenNumber: 3, type: 'OPD', status: 'SCHEDULED', reason: 'Right knee pain after running', source: 'RECEPTION', bookedBy: users['reception@dysoncare.in']._id },
      { hospital: hospital._id, patient: patients[3]._id, doctor: doctors[1]._id, department: depts.GENM._id, appointmentDate: today, slotTime: '11:30 AM', tokenNumber: 4, type: 'OPD', status: 'COMPLETED', reason: 'Thyroid dosage review', source: 'ONLINE' },
      { hospital: hospital._id, patient: patients[4]._id, doctor: doctors[0]._id, department: depts.CARD._id, appointmentDate: tomorrow, slotTime: '09:45 AM', tokenNumber: 1, type: 'FOLLOW_UP', status: 'SCHEDULED', reason: 'Post-discharge cardiac evaluation', source: 'DOCTOR' },
    ]);
  }

  // 7. Admissions (IPD & Emergency)
  const admissionDefs = [
    {
      admissionNumber: 'ADM-2026-101',
      patient: patients[4]._id,
      attendingDoctor: doctors[0]._id,
      department: depts.CARD._id,
      wardName: 'Cardiac Care Ward',
      roomNumber: 'CCW-204',
      bedNumber: 'B2',
      admissionType: 'IPD',
      status: 'ADMITTED',
      diagnosis: 'Unstable angina — under observation',
      admittedAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      admissionNumber: 'ADM-2026-102',
      patient: patients[2]._id,
      attendingDoctor: doctors[2]._id,
      department: depts.EMER._id,
      wardName: 'Emergency Bay',
      roomNumber: 'ER-03',
      bedNumber: 'E3',
      admissionType: 'EMERGENCY',
      status: 'ADMITTED',
      diagnosis: 'Suspected ligament tear — awaiting MRI',
      admittedAt: new Date(Date.now() - 6 * 3600000),
    },
    {
      admissionNumber: 'ADM-2026-099',
      patient: patients[1]._id,
      attendingDoctor: doctors[1]._id,
      department: depts.GENM._id,
      wardName: 'General Ward A',
      roomNumber: 'GW-108',
      bedNumber: 'A4',
      admissionType: 'IPD',
      status: 'DISCHARGED',
      diagnosis: 'Glycemic stabilization',
      dischargeSummary: 'Patient stable on adjusted oral medication. Review in 14 days.',
      admittedAt: new Date(Date.now() - 10 * 86400000),
      dischargedAt: new Date(Date.now() - 7 * 86400000),
    },
  ];
  for (const a of admissionDefs) {
    await Models.Admission.findOneAndUpdate(
      { admissionNumber: a.admissionNumber },
      { $setOnInsert: { hospital: hospital._id, ...a } },
      { upsert: true }
    );
  }

  // 8. Medical Records (Vitals, Nursing Notes, OT Note)
  if ((await Models.MedicalRecord.countDocuments()) === 0) {
    await Models.MedicalRecord.insertMany([
      {
        hospital: hospital._id,
        patient: patients[0]._id,
        doctor: doctors[0]._id,
        recordType: 'CONSULTATION',
        chiefComplaint: 'Occasional morning headache',
        diagnosis: 'Stage 1 Hypertension (controlled)',
        treatmentPlan: 'Continue low-sodium diet, home BP monitoring, repeat lipid panel in 3 months.',
        vitals: { bloodPressure: '132/84', heartRate: 76, temperature: 98.4, spo2: 99, weightKg: 74, heightCm: 173 },
        followUpDate: new Date(Date.now() + 14 * 86400000),
        recordedBy: users['dr.vikram@dysoncare.in']._id,
      },
      {
        hospital: hospital._id,
        patient: patients[4]._id,
        doctor: doctors[0]._id,
        recordType: 'VITALS',
        notes: 'Routine 4-hourly nursing monitoring. Patient resting comfortably, no chest discomfort.',
        vitals: { bloodPressure: '126/78', heartRate: 72, temperature: 98.6, spo2: 98, weightKg: 71 },
        recordedBy: users['nurse@dysoncare.in']._id,
      },
      {
        hospital: hospital._id,
        patient: patients[2]._id,
        doctor: doctors[2]._id,
        recordType: 'NURSING_NOTE',
        notes: 'Ice pack applied to right knee, limb elevated, pain score 4/10.',
        recordedBy: users['nurse@dysoncare.in']._id,
      },
      {
        hospital: hospital._id,
        patient: patients[4]._id,
        doctor: doctors[0]._id,
        recordType: 'OT_NOTE',
        diagnosis: 'Planned diagnostic coronary angiography',
        treatmentPlan: 'Pre-op checklist completed; fasting advised from midnight.',
        notes: 'Scheduled in Cath Lab / OT-1.',
        recordedBy: users['dr.vikram@dysoncare.in']._id,
      },
    ]);
  }

  // 9. Medicines (Pharmacy) & Low-stock examples
  const medDefs = [
    { code: 'MED-001', name: 'Paracetamol 650mg', genericName: 'Acetaminophen', category: 'ANALGESIC', manufacturer: 'Cipla', unit: 'tablet', batchNumber: 'PC2604A', expiryDate: new Date('2027-08-31'), stockQuantity: 420, reorderLevel: 100, purchasePrice: 1.5, sellingPrice: 2.5 },
    { code: 'MED-002', name: 'Amlodipine 5mg', genericName: 'Amlodipine Besylate', category: 'CARDIAC', manufacturer: 'Sun Pharma', unit: 'tablet', batchNumber: 'AM2601B', expiryDate: new Date('2027-05-31'), stockQuantity: 180, reorderLevel: 60, purchasePrice: 3.2, sellingPrice: 5.5 },
    { code: 'MED-003', name: 'Metformin 500mg SR', genericName: 'Metformin HCl', category: 'DIABETES', manufacturer: 'USV', unit: 'tablet', batchNumber: 'MT2602C', expiryDate: new Date('2027-03-31'), stockQuantity: 45, reorderLevel: 80, purchasePrice: 2.1, sellingPrice: 4.0 }, // Low stock alert!
    { code: 'MED-004', name: 'Pantoprazole 40mg', genericName: 'Pantoprazole Sodium', category: 'GASTRO', manufacturer: 'Alkem', unit: 'tablet', batchNumber: 'PN2605D', expiryDate: new Date('2027-11-30'), stockQuantity: 260, reorderLevel: 75, purchasePrice: 4.0, sellingPrice: 7.5 },
    { code: 'MED-005', name: 'Azithromycin 500mg', genericName: 'Azithromycin', category: 'ANTIBIOTIC', manufacturer: 'Dr. Reddys', unit: 'tablet', batchNumber: 'AZ2603E', expiryDate: new Date('2027-01-31'), stockQuantity: 18, reorderLevel: 40, purchasePrice: 14.0, sellingPrice: 22.0 }, // Low stock!
  ];
  for (const m of medDefs) {
    await Models.Medicine.findOneAndUpdate(
      { hospital: hospital._id, code: m.code },
      { $setOnInsert: { hospital: hospital._id, ...m } },
      { upsert: true }
    );
  }

  // 10. Suppliers & Inventory
  let supplier = await Models.Supplier.findOne({ hospital: hospital._id, code: 'SUP-01' });
  if (!supplier) {
    supplier = await Models.Supplier.create({
      hospital: hospital._id,
      name: 'MedLine Healthcare Supplies',
      code: 'SUP-01',
      contactPerson: 'Rakesh Tiwari',
      phone: '+91 20 2566 8800',
      email: 'orders@medline-supplies.in',
      address: 'Pune Industrial Estate',
    });
  }

  const invDefs = [
    { sku: 'INV-101', name: 'Nitrile Examination Gloves (Box of 100)', category: 'CONSUMABLE', unit: 'box', quantity: 65, reorderLevel: 20, unitCost: 340, location: 'Central Store' },
    { sku: 'INV-102', name: 'Sterile IV Cannula 20G', category: 'MEDICAL_SUPPLY', unit: 'piece', quantity: 140, reorderLevel: 50, unitCost: 48, location: 'Emergency Store' },
    { sku: 'INV-103', name: 'Digital Multipara Monitor', category: 'EQUIPMENT', unit: 'unit', quantity: 8, reorderLevel: 2, unitCost: 58000, location: 'Cardiac Ward' },
    { sku: 'INV-104', name: 'Surgical Masks 3-Ply (Box of 50)', category: 'CONSUMABLE', unit: 'box', quantity: 12, reorderLevel: 25, unitCost: 180, location: 'Central Store' }, // Low stock
  ];
  for (const item of invDefs) {
    await Models.Inventory.findOneAndUpdate(
      { hospital: hospital._id, sku: item.sku },
      { $setOnInsert: { hospital: hospital._id, supplier: supplier._id, ...item } },
      { upsert: true }
    );
  }

  // 11. Lab Orders & Results
  const lab1 = await Models.LabOrder.findOneAndUpdate(
    { orderNumber: 'LAB-2026-501' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        orderNumber: 'LAB-2026-501',
        patient: patients[0]._id,
        orderedBy: doctors[0]._id,
        tests: [{ name: 'Complete Blood Count (CBC)', code: 'CBC', price: 450 }, { name: 'Lipid Profile', code: 'LIPID', price: 750 }],
        priority: 'ROUTINE',
        sampleStatus: 'COMPLETED',
        status: 'VERIFIED',
        notes: 'Fasting morning sample collected.',
      },
    },
    { upsert: true, new: true }
  );
  await Models.LabOrder.findOneAndUpdate(
    { orderNumber: 'LAB-2026-502' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        orderNumber: 'LAB-2026-502',
        patient: patients[1]._id,
        orderedBy: doctors[1]._id,
        tests: [{ name: 'HbA1c', code: 'HBA1C', price: 600 }, { name: 'Fasting Blood Sugar', code: 'FBS', price: 150 }],
        priority: 'URGENT',
        sampleStatus: 'PROCESSING',
        status: 'IN_PROGRESS',
        notes: 'Priority for afternoon OPD review.',
      },
    },
    { upsert: true }
  );
  if ((await Models.LabResult.countDocuments()) === 0) {
    await Models.LabResult.insertMany([
      { hospital: hospital._id, labOrder: lab1._id, patient: patients[0]._id, testName: 'Hemoglobin', value: '14.2', unit: 'g/dL', referenceRange: '13.0 - 17.0', flag: 'NORMAL', enteredBy: users['lab@dysoncare.in']._id, verifiedBy: users['dr.vikram@dysoncare.in']._id, verifiedAt: new Date() },
      { hospital: hospital._id, labOrder: lab1._id, patient: patients[0]._id, testName: 'Total Cholesterol', value: '208', unit: 'mg/dL', referenceRange: '< 200', flag: 'HIGH', enteredBy: users['lab@dysoncare.in']._id, verifiedBy: users['dr.vikram@dysoncare.in']._id, verifiedAt: new Date() },
    ]);
  }

  // 12. Radiology Orders
  await Models.RadiologyOrder.findOneAndUpdate(
    { orderNumber: 'RAD-2026-301' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        orderNumber: 'RAD-2026-301',
        patient: patients[2]._id,
        orderedBy: doctors[2]._id,
        modality: 'MRI',
        bodyPart: 'Right Knee Joint',
        scheduledAt: new Date(Date.now() + 3 * 3600000),
        status: 'SCHEDULED',
      },
    },
    { upsert: true }
  );
  await Models.RadiologyOrder.findOneAndUpdate(
    { orderNumber: 'RAD-2026-302' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        orderNumber: 'RAD-2026-302',
        patient: patients[4]._id,
        orderedBy: doctors[0]._id,
        modality: 'XRAY',
        bodyPart: 'Chest PA View',
        findings: 'Cardiomediastinal silhouette mildly prominent. Lung fields clear.',
        impression: 'No acute pulmonary consolidation.',
        status: 'VERIFIED',
        verifiedBy: users['radiology@dysoncare.in']._id,
        verifiedAt: new Date(),
      },
    },
    { upsert: true }
  );

  // 13. Bills & Payments
  const bill1 = await Models.Bill.findOneAndUpdate(
    { billNumber: 'INV-2026-1001' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        billNumber: 'INV-2026-1001',
        patient: patients[0]._id,
        sourceModule: 'OPD',
        items: [
          { description: 'Cardiology Consultation', quantity: 1, unitPrice: 1000, taxRate: 0, total: 1000 },
          { description: 'CBC + Lipid Profile Lab Panel', quantity: 1, unitPrice: 1200, taxRate: 0, total: 1200 },
        ],
        subtotal: 2200,
        discount: 0,
        taxAmount: 0,
        totalAmount: 2200,
        paidAmount: 2200,
        balanceAmount: 0,
        status: 'PAID',
        issuedBy: users['accounts@dysoncare.in']._id,
      },
    },
    { upsert: true, new: true }
  );
  await Models.Bill.findOneAndUpdate(
    { billNumber: 'INV-2026-1002' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        billNumber: 'INV-2026-1002',
        patient: patients[4]._id,
        sourceModule: 'IPD',
        items: [
          { description: 'Cardiac Care Ward (2 Days)', quantity: 2, unitPrice: 4500, taxRate: 0, total: 9000 },
          { description: 'Chest X-Ray & Monitoring', quantity: 1, unitPrice: 2800, taxRate: 0, total: 2800 },
        ],
        subtotal: 11800,
        discount: 500,
        taxAmount: 0,
        totalAmount: 11300,
        paidAmount: 5000,
        balanceAmount: 6300,
        status: 'PARTIAL',
        issuedBy: users['accounts@dysoncare.in']._id,
      },
    },
    { upsert: true }
  );
  await Models.Payment.findOneAndUpdate(
    { receiptNumber: 'RCP-2026-9001' },
    {
      $setOnInsert: {
        hospital: hospital._id,
        receiptNumber: 'RCP-2026-9001',
        bill: bill1._id,
        patient: patients[0]._id,
        amount: 2200,
        method: 'UPI',
        referenceNumber: 'UPI-6348912001',
        type: 'PAYMENT',
        receivedBy: users['reception@dysoncare.in']._id,
      },
    },
    { upsert: true }
  );

  // 14. Shifts, Attendance & Payroll
  const shiftDefs = [
    { code: 'MORN', name: 'Morning Shift', type: 'MORNING', startTime: '07:00', endTime: '15:00' },
    { code: 'EVEN', name: 'Evening Shift', type: 'EVENING', startTime: '15:00', endTime: '23:00' },
    { code: 'NIGH', name: 'Night Duty', type: 'NIGHT', startTime: '23:00', endTime: '07:00' },
  ];
  const shifts = [];
  for (const s of shiftDefs) {
    shifts.push(
      await Models.Shift.findOneAndUpdate(
        { hospital: hospital._id, code: s.code },
        { $setOnInsert: { hospital: hospital._id, ...s } },
        { upsert: true, new: true }
      )
    );
  }

  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);
  for (let i = 0; i < Math.min(employees.length, 5); i += 1) {
    await Models.Attendance.findOneAndUpdate(
      { employee: employees[i]._id, date: todayDate },
      {
        $setOnInsert: {
          hospital: hospital._id,
          employee: employees[i]._id,
          date: todayDate,
          checkIn: new Date(todayDate.getTime() + (8 + (i % 2)) * 3600000),
          status: i === 3 ? 'LATE' : 'PRESENT',
          source: 'WEB',
        },
      },
      { upsert: true }
    );
  }

  const now = new Date();
  for (let i = 0; i < Math.min(employees.length, 4); i += 1) {
    const emp = employees[i];
    const netPay = emp.salaryStructure.basic + emp.salaryStructure.allowances - emp.salaryStructure.deductions;
    await Models.Payroll.findOneAndUpdate(
      { employee: emp._id, periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1 },
      {
        $setOnInsert: {
          hospital: hospital._id,
          employee: emp._id,
          periodYear: now.getFullYear(),
          periodMonth: now.getMonth() + 1,
          basicSalary: emp.salaryStructure.basic,
          allowances: emp.salaryStructure.allowances,
          deductions: emp.salaryStructure.deductions,
          netPay,
          status: i < 2 ? 'PAID' : 'APPROVED',
        },
      },
      { upsert: true }
    );
  }

  // 15. Sample Notifications
  if ((await Models.Notification.countDocuments()) === 0) {
    await Models.Notification.insertMany([
      { hospital: hospital._id, recipient: users['patient@dysoncare.in']._id, title: 'Lab Report Ready', message: 'Your CBC & Lipid Profile results have been verified by Dr. Vikram Deshmukh.', type: 'LAB_REPORT' },
      { hospital: hospital._id, recipient: users['patient@dysoncare.in']._id, title: 'Appointment Reminder', message: 'Token #1 scheduled today at 10:00 AM with Dr. Vikram Deshmukh (Cardiology).', type: 'APPOINTMENT' },
      { hospital: hospital._id, recipient: users['dr.vikram@dysoncare.in']._id, title: 'Patient Checked In', message: 'Rahul Mehta (DCH-2026-0001) has checked in for his 10:00 AM Cardiology visit.', type: 'APPOINTMENT' },
      { hospital: hospital._id, recipient: users['pharmacy@dysoncare.in']._id, title: 'Low Medicine Stock Alert', message: 'Azithromycin 500mg and Metformin 500mg SR are below reorder level.', type: 'ALERT' },
    ]);
  }

  // 16. Sample Enquiry
  if ((await Models.Enquiry.countDocuments()) === 0) {
    await Models.Enquiry.create({
      fullName: 'Dr. Sandeep Kulkarni',
      email: 'director@lifelineclinic.in',
      phone: '+91 98230 55441',
      hospitalName: 'Lifeline Multi-Specialty Clinic',
      bedCapacity: '25-50 beds',
      message: 'Looking for OPD queue, pharmacy billing, and patient report portal for our doctors.',
      status: 'NEW',
    });
  }

  console.log('\n==============================================================');
  console.log(' Dysonway HMS — Sample Hospital Data Seeded Successfully!');
  console.log('==============================================================');
  console.log(` Shared Sample Login Password: ${DEMO_PASSWORD}\n`);
  for (const u of DEMO_USERS) {
    console.log(`  [${u.role.padEnd(14)}] ${u.email.padEnd(26)} (${u.fullName})`);
  }
  console.log('==============================================================\n');

  await disconnectDatabase();
  process.exit(0);
}

run().catch(async (err) => {
  logger.error('Seed failed', { message: err.message });
  await disconnectDatabase();
  process.exit(1);
});
