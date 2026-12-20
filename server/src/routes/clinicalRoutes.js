import { Router } from 'express';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import * as c from '../controllers/clinicalController.js';

const router = Router();
router.use(authenticate, allowOnlyAfterPasswordChange);

const STAFF_WRITE = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'DOCTOR'];
const CLINICAL_WRITE = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR'];
const IPD_CARE = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'LAB_TECH', 'RADIOLOGIST'];
const BILLING_WRITE = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'];

// Doctors list (everyone logged in, including Patients for booking)
router.get('/doctors', c.listDoctors);

// Patients
router.get('/patients', c.listPatients);
router.post('/patients', requireRoles(...STAFF_WRITE), c.registerPatient);
router.patch('/patients/:id', requireRoles(...STAFF_WRITE), c.updatePatient);
router.get('/patients/:id/summary', c.getPatientFullSummary);

// Appointments
router.get('/appointments', c.listAppointments);
router.post('/appointments', c.bookAppointment);
router.patch('/appointments/:id/status', c.updateAppointmentStatus);

// Consultations, Diagnosis, Prescriptions, Tests & Doctor Discount
router.get('/consultations', c.listConsultations);
router.post('/consultations', requireRoles(...CLINICAL_WRITE), c.createConsultation);

// IPD Admissions & Full Care/Charge Tracking
router.get('/admissions', c.listAdmissions);
router.post('/admissions', requireRoles(...STAFF_WRITE), c.createAdmission);
router.post('/admissions/:id/notes', requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'NURSE'), c.addAdmissionNote);
router.post('/admissions/:id/charges', requireRoles(...IPD_CARE), c.addAdmissionCharge);
router.patch('/admissions/:id/discount', requireRoles(...CLINICAL_WRITE), c.setAdmissionDiscount);
router.post('/admissions/:id/discharge', requireRoles(...CLINICAL_WRITE), c.dischargeAdmission);

// Billing, Payments & Printable Receipts
router.get('/bills', c.listBills);
router.post('/bills/:id/pay', requireRoles(...BILLING_WRITE), c.collectBillPayment);
router.get('/bills/:id/receipt', c.getPrintableBill);

export default router;
