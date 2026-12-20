import bcrypt from 'bcryptjs';
import * as Models from '../models/index.js';
import { env } from '../config/env.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../services/auditService.js';

async function getHospital(req) {
  if (req.user?.hospital?._id) return req.user.hospital;
  const h = await Models.Hospital.findOne({ isPrimary: true });
  if (!h) throw new ApiError(500, 'Hospital record not initialized', 'HOSPITAL_MISSING');
  return h;
}

async function getMyPatient(userId) {
  return Models.Patient.findOne({ user: userId });
}

async function generateCode(prefix, Model, field) {
  const count = await Model.countDocuments();
  const year = new Date().getFullYear();
  let seq = count + 1;
  while (seq < count + 50) {
    const candidate = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
    const exists = await Model.exists({ [field]: candidate });
    if (!exists) return candidate;
    seq += 1;
  }
  return `${prefix}-${year}-${Date.now().toString().slice(-5)}`;
}

function calcDiscountAmount(subtotal, amount, percent) {
  const pct = Number(percent || 0);
  const flat = Number(amount || 0);
  let disc = flat > 0 ? flat : pct > 0 ? (subtotal * pct) / 100 : 0;
  disc = Math.max(0, Math.min(subtotal, Math.round(disc)));
  return disc;
}

function calcAdmissionTotals(admission) {
  const admittedAt = new Date(admission.admittedAt || Date.now());
  const endAt = admission.dischargedAt ? new Date(admission.dischargedAt) : new Date();
  const days = Math.max(1, Math.ceil((endAt.getTime() - admittedAt.getTime()) / 86400000));
  const dailyRate = Number(admission.dailyRoomRate || 0);
  const roomCharge = days * dailyRate;
  const extraCharges = (admission.charges || []).reduce((sum, c) => sum + Number(c.total || 0), 0);
  const subtotal = roomCharge + extraCharges;
  const discount = calcDiscountAmount(
    subtotal,
    admission.doctorDiscount?.amount,
    admission.doctorDiscount?.percent
  );
  return {
    days,
    dailyRate,
    roomCharge,
    extraCharges,
    subtotal,
    discount,
    netTotal: Math.max(0, subtotal - discount),
  };
}

// ---------- Doctors Directory (for Booking & Dropdowns) ----------
export const listDoctors = asyncHandler(async (_req, res) => {
  const doctors = await Models.Doctor.find()
    .populate('user', 'fullName email phone')
    .populate('department', 'name code')
    .sort({ createdAt: 1 })
    .lean();

  res.json({
    success: true,
    data: {
      doctors: doctors.map((d) => ({
        _id: d._id,
        name: d.user?.fullName || 'Doctor',
        email: d.user?.email || '',
        department: d.department?.name || 'General',
        specialization: d.specialization,
        qualifications: d.qualifications || [],
        experienceYears: d.experienceYears || 0,
        consultationFee: d.consultationFee || 0,
        isAvailable: d.isAvailable,
      })),
    },
  });
});

// ---------- Patients (Register + Optional Patient Login + Record) ----------
export const listPatients = asyncHandler(async (req, res) => {
  const isPatient = req.user.role === 'PATIENT';
  const search = String(req.query.search || '').trim();
  const filter = {};

  if (isPatient) {
    filter.user = req.user._id;
  } else if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ firstName: rx }, { lastName: rx }, { mrn: rx }, { phone: rx }, { email: rx }];
  }

  const patients = await Models.Patient.find(filter)
    .populate('user', 'email isActive mustChangePassword')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, data: { patients } });
});

export const registerPatient = asyncHandler(async (req, res) => {
  const hospital = await getHospital(req);
  const {
    firstName,
    lastName,
    gender = 'MALE',
    dateOfBirth,
    bloodGroup = 'UNKNOWN',
    phone,
    email = '',
    address = '',
    emergencyContact = {},
    allergies = '',
    chronicConditions = '',
    createLogin = false,
    loginPassword = '',
  } = req.body;

  if (!firstName?.trim() || !phone?.trim()) {
    throw new ApiError(400, 'Patient first name and phone number are required.', 'VALIDATION_ERROR');
  }

  let linkedUser = null;
  if (createLogin) {
    const loginEmail = String(email || '').trim().toLowerCase();
    if (!loginEmail) {
      throw new ApiError(400, 'Email address is required to create a patient login.', 'EMAIL_REQUIRED');
    }
    if (!loginPassword || loginPassword.length < 8) {
      throw new ApiError(400, 'Patient login password must be at least 8 characters.', 'WEAK_PASSWORD');
    }
    const existingUser = await Models.User.findOne({ email: loginEmail }).lean();
    if (existingUser) {
      throw new ApiError(409, 'A login account with this email already exists.', 'DUPLICATE_EMAIL');
    }
    const passwordHash = await bcrypt.hash(loginPassword, env.bcryptSaltRounds);
    linkedUser = await Models.User.create({
      fullName: `${firstName.trim()} ${(lastName || '').trim()}`.trim(),
      email: loginEmail,
      phone: phone.trim(),
      role: 'PATIENT',
      passwordHash,
      hospital: hospital._id,
      isActive: true,
      mustChangePassword: false, // Receptionist hands password directly to patient
      createdBy: req.user._id,
    });
  }

  const mrnPrefix = hospital.code || 'HOSP';
  const mrn = await generateCode(mrnPrefix, Models.Patient, 'mrn');
  const toList = (val) =>
    Array.isArray(val)
      ? val.filter(Boolean)
      : String(val || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

  const patient = await Models.Patient.create({
    hospital: hospital._id,
    user: linkedUser?._id || null,
    mrn,
    firstName: firstName.trim(),
    lastName: (lastName || '').trim() || '-',
    gender,
    dateOfBirth: dateOfBirth || null,
    bloodGroup,
    phone: phone.trim(),
    email: String(email || '').trim().toLowerCase(),
    address: String(address || '').trim(),
    emergencyContact: {
      name: emergencyContact?.name || '',
      relation: emergencyContact?.relation || '',
      phone: emergencyContact?.phone || '',
    },
    allergies: toList(allergies),
    chronicConditions: toList(chronicConditions),
    consentGiven: true,
    isActive: true,
  });

  await recordAudit({
    req,
    action: 'USER_CREATED',
    module: 'patients',
    resourceType: 'Patient',
    resourceId: patient._id,
    summary: `Registered patient ${patient.firstName} ${patient.lastName} (${patient.mrn})${linkedUser ? ' with portal login' : ''}`,
  });

  const populated = await Models.Patient.findById(patient._id).populate('user', 'email isActive').lean();
  res.status(201).json({
    success: true,
    message: linkedUser
      ? `Patient ${patient.mrn} registered and portal login created!`
      : `Patient ${patient.mrn} registered successfully.`,
    data: { patient: populated },
  });
});

export const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Models.Patient.findById(req.params.id);
  if (!patient) throw new ApiError(404, 'Patient not found', 'NOT_FOUND');

  const {
    firstName,
    lastName,
    phone,
    email,
    address,
    bloodGroup,
    allergies,
    chronicConditions,
    enableLogin,
    loginPassword,
  } = req.body;

  if (firstName) patient.firstName = firstName.trim();
  if (typeof lastName === 'string') patient.lastName = lastName.trim() || '-';
  if (phone) patient.phone = phone.trim();
  if (typeof email === 'string') patient.email = email.trim().toLowerCase();
  if (typeof address === 'string') patient.address = address.trim();
  if (bloodGroup) patient.bloodGroup = bloodGroup;
  if (allergies !== undefined) {
    patient.allergies = String(allergies || '').split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (chronicConditions !== undefined) {
    patient.chronicConditions = String(chronicConditions || '').split(',').map((s) => s.trim()).filter(Boolean);
  }

  // Allow receptionist/admin to enable a patient login later!
  if (enableLogin && !patient.user) {
    const loginEmail = String(email || patient.email || '').trim().toLowerCase();
    if (!loginEmail) throw new ApiError(400, 'Please enter an email to create the patient login.', 'EMAIL_REQUIRED');
    if (!loginPassword || loginPassword.length < 8) {
      throw new ApiError(400, 'Password must be at least 8 characters.', 'WEAK_PASSWORD');
    }
    const existing = await Models.User.findOne({ email: loginEmail }).lean();
    if (existing) throw new ApiError(409, 'A login with this email already exists.', 'DUPLICATE_EMAIL');

    const passwordHash = await bcrypt.hash(loginPassword, env.bcryptSaltRounds);
    const createdUser = await Models.User.create({
      fullName: `${patient.firstName} ${patient.lastName}`.trim(),
      email: loginEmail,
      phone: patient.phone,
      role: 'PATIENT',
      passwordHash,
      hospital: patient.hospital,
      isActive: true,
      mustChangePassword: false,
      createdBy: req.user._id,
    });
    patient.user = createdUser._id;
    patient.email = loginEmail;
  }

  await patient.save();
  const updated = await Models.Patient.findById(patient._id).populate('user', 'email isActive').lean();
  res.json({ success: true, message: 'Patient details updated.', data: { patient: updated } });
});

export const getPatientFullSummary = asyncHandler(async (req, res) => {
  let patientId = req.params.id;
  if (patientId === 'me') {
    const mine = await getMyPatient(req.user._id);
    if (!mine) {
      return res.json({
        success: true,
        data: { patient: null, appointments: [], consultations: [], admissions: [], bills: [], labOrders: [], radiologyOrders: [] },
      });
    }
    patientId = mine._id;
  }

  const patient = await Models.Patient.findById(patientId).populate('user', 'email isActive').lean();
  if (!patient) throw new ApiError(404, 'Patient not found', 'NOT_FOUND');

  // Strict privacy: patients can only view their own record
  if (req.user.role === 'PATIENT' && String(patient.user?._id || patient.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only view your own medical records.', 'FORBIDDEN_PRIVACY');
  }

  const [hospital, appointments, consultations, admissions, bills, labOrders, radiologyOrders] = await Promise.all([
    Models.Hospital.findOne({ isPrimary: true }).select('name code contact address branding').lean(),
    Models.Appointment.find({ patient: patient._id })
      .populate({ path: 'doctor', populate: [{ path: 'user', select: 'fullName' }, { path: 'department', select: 'name' }] })
      .sort({ appointmentDate: -1 })
      .lean(),
    Models.MedicalRecord.find({ patient: patient._id, recordType: 'CONSULTATION' })
      .populate({ path: 'doctor', populate: [{ path: 'user', select: 'fullName' }, { path: 'department', select: 'name' }] })
      .populate('linkedBill')
      .sort({ createdAt: -1 })
      .lean(),
    Models.Admission.find({ patient: patient._id })
      .populate({ path: 'attendingDoctor', populate: { path: 'user', select: 'fullName' } })
      .populate('finalBill')
      .sort({ admittedAt: -1 })
      .lean(),
    Models.Bill.find({ patient: patient._id }).sort({ createdAt: -1 }).lean(),
    Models.LabOrder.find({ patient: patient._id }).sort({ createdAt: -1 }).lean(),
    Models.RadiologyOrder.find({ patient: patient._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const admissionsWithTotals = admissions.map((ad) => ({ ...ad, billingSummary: calcAdmissionTotals(ad) }));

  res.json({
    success: true,
    data: {
      hospital,
      patient,
      appointments,
      consultations,
      admissions: admissionsWithTotals,
      bills,
      labOrders,
      radiologyOrders,
    },
  });
});

// ---------- Appointments (Patient Self-Book & Reception Book) ----------
export const listAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'PATIENT') {
    const mine = await getMyPatient(req.user._id);
    if (!mine) return res.json({ success: true, data: { appointments: [] } });
    filter.patient = mine._id;
  } else if (req.query.status) {
    filter.status = String(req.query.status).toUpperCase();
  }

  const appointments = await Models.Appointment.find(filter)
    .populate('patient', 'firstName lastName mrn phone bloodGroup allergies')
    .populate({ path: 'doctor', populate: [{ path: 'user', select: 'fullName' }, { path: 'department', select: 'name' }] })
    .sort({ appointmentDate: -1, tokenNumber: 1 })
    .limit(100)
    .lean();

  res.json({ success: true, data: { appointments } });
});

export const bookAppointment = asyncHandler(async (req, res) => {
  const hospital = await getHospital(req);
  const { patientId, doctorId, appointmentDate, slotTime, type = 'OPD', reason = '' } = req.body;

  let resolvedPatient = null;
  if (req.user.role === 'PATIENT') {
    resolvedPatient = await getMyPatient(req.user._id);
    if (!resolvedPatient) {
      throw new ApiError(400, 'Your patient profile is not linked yet. Please contact Reception.', 'PATIENT_PROFILE_MISSING');
    }
  } else {
    resolvedPatient = await Models.Patient.findById(patientId);
    if (!resolvedPatient) throw new ApiError(404, 'Selected patient not found.', 'PATIENT_NOT_FOUND');
  }

  const doctor = await Models.Doctor.findById(doctorId);
  if (!doctor) throw new ApiError(404, 'Selected doctor not found.', 'DOCTOR_NOT_FOUND');
  if (!appointmentDate || !slotTime) {
    throw new ApiError(400, 'Please select an appointment date and time slot.', 'VALIDATION_ERROR');
  }

  const apptDate = new Date(appointmentDate);
  const dayStart = new Date(apptDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart.getTime() + 86400000);

  const countForDay = await Models.Appointment.countDocuments({
    doctor: doctor._id,
    appointmentDate: { $gte: dayStart, $lt: dayEnd },
  });

  const created = await Models.Appointment.create({
    hospital: hospital._id,
    patient: resolvedPatient._id,
    doctor: doctor._id,
    department: doctor.department || null,
    appointmentDate: dayStart,
    slotTime,
    tokenNumber: countForDay + 1,
    type,
    status: 'SCHEDULED',
    reason: reason.trim(),
    source: req.user.role === 'PATIENT' ? 'ONLINE' : req.user.role === 'DOCTOR' ? 'DOCTOR' : 'RECEPTION',
    bookedBy: req.user._id,
  });

  const populated = await Models.Appointment.findById(created._id)
    .populate('patient', 'firstName lastName mrn phone')
    .populate({ path: 'doctor', populate: { path: 'user', select: 'fullName' } })
    .lean();

  res.status(201).json({
    success: true,
    message: `Appointment booked! Token #${created.tokenNumber}`,
    data: { appointment: populated },
  });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const appt = await Models.Appointment.findById(req.params.id);
  if (!appt) throw new ApiError(404, 'Appointment not found', 'NOT_FOUND');

  const { status } = req.body;
  const allowed = ['SCHEDULED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
  if (!allowed.includes(status)) throw new ApiError(400, 'Invalid status', 'VALIDATION_ERROR');

  if (req.user.role === 'PATIENT' && status !== 'CANCELLED') {
    throw new ApiError(403, 'Patients can only cancel appointments.', 'FORBIDDEN_ACTION');
  }

  appt.status = status;
  await appt.save();
  res.json({ success: true, message: `Appointment marked as ${status.replace(/_/g, ' ')}.`, data: { appointment: appt } });
});

// ---------- Doctor Consultation, Diagnosis, Medicines, Tests & Discount ----------
export const listConsultations = asyncHandler(async (req, res) => {
  const filter = { recordType: 'CONSULTATION' };
  if (req.user.role === 'PATIENT') {
    const mine = await getMyPatient(req.user._id);
    if (!mine) return res.json({ success: true, data: { consultations: [] } });
    filter.patient = mine._id;
  }

  const consultations = await Models.MedicalRecord.find(filter)
    .populate('patient', 'firstName lastName mrn phone bloodGroup allergies gender')
    .populate({ path: 'doctor', populate: [{ path: 'user', select: 'fullName' }, { path: 'department', select: 'name' }] })
    .populate('linkedBill')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, data: { consultations } });
});

export const createConsultation = asyncHandler(async (req, res) => {
  const hospital = await getHospital(req);
  const {
    patientId,
    appointmentId = null,
    doctorId = null,
    chiefComplaint = '',
    diagnosis = '',
    treatmentPlan = '',
    notes = '',
    vitals = {},
    medicines = [],
    recommendedTests = [],
    discountAmount = 0,
    discountPercent = 0,
    discountReason = '',
    followUpDate = null,
    generateBill = true,
  } = req.body;

  const patient = await Models.Patient.findById(patientId);
  if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');

  // Resolve doctor profile
  let doctor = doctorId ? await Models.Doctor.findById(doctorId).populate('user', 'fullName') : null;
  if (!doctor) {
    doctor = await Models.Doctor.findOne({ user: req.user._id }).populate('user', 'fullName');
  }
  if (!doctor) {
    doctor = await Models.Doctor.findOne().populate('user', 'fullName');
  }
  if (!doctor) throw new ApiError(400, 'No consulting doctor found.', 'DOCTOR_NOT_FOUND');

  const cleanMeds = (medicines || [])
    .filter((m) => m && String(m.medicineName || '').trim())
    .map((m) => ({
      medicineName: String(m.medicineName).trim(),
      dosage: String(m.dosage || '').trim(),
      frequency: String(m.frequency || '').trim(),
      durationDays: Number(m.durationDays || 5),
      instructions: String(m.instructions || '').trim(),
    }));

  const cleanTests = (recommendedTests || [])
    .filter((t) => t && String(t.name || '').trim())
    .map((t) => ({
      name: String(t.name).trim(),
      category: t.category === 'RADIOLOGY' ? 'RADIOLOGY' : 'LAB',
      price: Math.max(0, Number(t.price || 0)),
    }));

  const record = await Models.MedicalRecord.create({
    hospital: hospital._id,
    patient: patient._id,
    doctor: doctor._id,
    appointment: appointmentId || null,
    recordType: 'CONSULTATION',
    chiefComplaint: chiefComplaint.trim(),
    diagnosis: diagnosis.trim(),
    treatmentPlan: treatmentPlan.trim(),
    notes: notes.trim(),
    vitals: {
      bloodPressure: vitals?.bloodPressure || '',
      heartRate: vitals?.heartRate ? Number(vitals.heartRate) : undefined,
      temperature: vitals?.temperature ? Number(vitals.temperature) : undefined,
      spo2: vitals?.spo2 ? Number(vitals.spo2) : undefined,
      weightKg: vitals?.weightKg ? Number(vitals.weightKg) : undefined,
    },
    medicines: cleanMeds,
    recommendedTests: cleanTests,
    doctorDiscount: {
      amount: Math.max(0, Number(discountAmount || 0)),
      percent: Math.max(0, Math.min(100, Number(discountPercent || 0))),
      reason: String(discountReason || '').trim(),
    },
    followUpDate: followUpDate || null,
    recordedBy: req.user._id,
  });

  // Also create Prescription record if medicines given
  if (cleanMeds.length > 0) {
    await Models.Prescription.create({
      hospital: hospital._id,
      patient: patient._id,
      doctor: doctor._id,
      medicalRecord: record._id,
      items: cleanMeds,
      advice: treatmentPlan.trim() || notes.trim(),
      status: 'ACTIVE',
    });
  }

  // Create Lab / Radiology orders automatically if doctor added tests
  const labTests = cleanTests.filter((t) => t.category === 'LAB');
  if (labTests.length > 0) {
    const orderNumber = await generateCode('LAB', Models.LabOrder, 'orderNumber');
    await Models.LabOrder.create({
      hospital: hospital._id,
      orderNumber,
      patient: patient._id,
      orderedBy: doctor._id,
      tests: labTests.map((t) => ({ name: t.name, code: '', price: t.price })),
      priority: 'ROUTINE',
      status: 'ORDERED',
    });
  }
  const radTests = cleanTests.filter((t) => t.category === 'RADIOLOGY');
  for (const rt of radTests) {
    const orderNumber = await generateCode('RAD', Models.RadiologyOrder, 'orderNumber');
    await Models.RadiologyOrder.create({
      hospital: hospital._id,
      orderNumber,
      patient: patient._id,
      orderedBy: doctor._id,
      modality: /mri/i.test(rt.name) ? 'MRI' : /ct/i.test(rt.name) ? 'CT' : /ultra|usg/i.test(rt.name) ? 'ULTRASOUND' : 'XRAY',
      bodyPart: rt.name,
      status: 'ORDERED',
    });
  }

  // Mark linked appointment completed
  if (appointmentId) {
    await Models.Appointment.findByIdAndUpdate(appointmentId, { status: 'COMPLETED' });
  }

  // Auto-generate OPD bill for Receptionist with consultation fee + tests - doctor discount
  let bill = null;
  if (generateBill) {
    const billNumber = await generateCode('INV', Models.Bill, 'billNumber');
    const fee = Number(doctor.consultationFee || 500);
    const items = [{ description: `Consultation — ${doctor.user?.fullName || 'Doctor'}`, quantity: 1, unitPrice: fee, taxRate: 0, total: fee }];
    for (const t of cleanTests) {
      if (t.price > 0) {
        items.push({ description: `${t.category === 'RADIOLOGY' ? 'Scan' : 'Lab Test'} — ${t.name}`, quantity: 1, unitPrice: t.price, taxRate: 0, total: t.price });
      }
    }
    const subtotal = items.reduce((s, i) => s + i.total, 0);
    const discount = calcDiscountAmount(subtotal, discountAmount, discountPercent);
    const totalAmount = Math.max(0, subtotal - discount);

    bill = await Models.Bill.create({
      hospital: hospital._id,
      billNumber,
      patient: patient._id,
      appointment: appointmentId || null,
      consultation: record._id,
      sourceModule: 'OPD',
      items,
      subtotal,
      discount,
      discountReason: String(discountReason || '').trim(),
      discountBy: discount > 0 ? doctor.user?.fullName || req.user.fullName : '',
      taxAmount: 0,
      totalAmount,
      paidAmount: 0,
      balanceAmount: totalAmount,
      status: totalAmount === 0 ? 'PAID' : 'UNPAID',
      issuedBy: req.user._id,
    });

    record.linkedBill = bill._id;
    await record.save();
  }

  // Notify patient if portal login exists
  if (patient.user) {
    await Models.Notification.create({
      hospital: hospital._id,
      recipient: patient.user,
      title: 'Consultation Summary Ready',
      message: `Your visit with ${doctor.user?.fullName || 'your doctor'} is complete. View your diagnosis, medicines, and bill in your portal.`,
      type: 'INFO',
    });
  }

  const populated = await Models.MedicalRecord.findById(record._id)
    .populate('patient', 'firstName lastName mrn phone bloodGroup allergies gender')
    .populate({ path: 'doctor', populate: [{ path: 'user', select: 'fullName' }, { path: 'department', select: 'name' }] })
    .populate('linkedBill')
    .lean();

  res.status(201).json({
    success: true,
    message: bill
      ? `Consultation saved! Ready to print & collect ₹${bill.totalAmount} at Reception.`
      : 'Consultation & prescription saved.',
    data: { consultation: populated, bill },
  });
});

// ---------- IPD Admissions (Sister Notes, Medicines, Tests, Room Charge, Discount, Discharge) ----------
export const listAdmissions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'PATIENT') {
    const mine = await getMyPatient(req.user._id);
    if (!mine) return res.json({ success: true, data: { admissions: [] } });
    filter.patient = mine._id;
  }

  const admissions = await Models.Admission.find(filter)
    .populate('patient', 'firstName lastName mrn phone bloodGroup allergies')
    .populate({ path: 'attendingDoctor', populate: { path: 'user', select: 'fullName' } })
    .populate('finalBill')
    .sort({ status: 1, admittedAt: -1 })
    .limit(100)
    .lean();

  const data = admissions.map((ad) => ({
    ...ad,
    billingSummary: calcAdmissionTotals(ad),
  }));

  res.json({ success: true, data: { admissions: data } });
});

export const createAdmission = asyncHandler(async (req, res) => {
  const hospital = await getHospital(req);
  const { patientId, doctorId, wardName, roomNumber, bedNumber, dailyRoomRate = 2500, admissionType = 'IPD', diagnosis = '' } = req.body;

  const patient = await Models.Patient.findById(patientId);
  if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');

  let doctor = doctorId ? await Models.Doctor.findById(doctorId) : await Models.Doctor.findOne({ user: req.user._id });
  if (!doctor) doctor = await Models.Doctor.findOne();
  if (!doctor) throw new ApiError(400, 'Please assign an attending doctor.', 'DOCTOR_NOT_FOUND');

  const admissionNumber = await generateCode('ADM', Models.Admission, 'admissionNumber');
  const admission = await Models.Admission.create({
    hospital: hospital._id,
    admissionNumber,
    patient: patient._id,
    attendingDoctor: doctor._id,
    department: doctor.department || null,
    wardName: wardName || 'General Ward',
    roomNumber: roomNumber || '',
    bedNumber: bedNumber || '',
    dailyRoomRate: Math.max(0, Number(dailyRoomRate || 0)),
    admissionType,
    diagnosis: diagnosis.trim(),
    status: 'ADMITTED',
    admittedAt: new Date(),
  });

  res.status(201).json({
    success: true,
    message: `Patient admitted (${admissionNumber}) in ${admission.wardName} ${admission.roomNumber}`.trim(),
    data: { admission: { ...admission.toObject(), billingSummary: calcAdmissionTotals(admission) } },
  });
});

export const addAdmissionNote = asyncHandler(async (req, res) => {
  const ad = await Models.Admission.findById(req.params.id);
  if (!ad) throw new ApiError(404, 'Admission record not found', 'NOT_FOUND');

  const { note, bloodPressure = '', heartRate, temperature, spo2 } = req.body;
  if (!note?.trim()) throw new ApiError(400, 'Note text is required.', 'VALIDATION_ERROR');

  ad.nursingNotes.push({
    note: note.trim(),
    bloodPressure,
    heartRate: heartRate ? Number(heartRate) : null,
    temperature: temperature ? Number(temperature) : null,
    spo2: spo2 ? Number(spo2) : null,
    recordedByName: req.user.fullName,
    recordedBy: req.user._id,
    recordedAt: new Date(),
  });
  await ad.save();

  res.status(201).json({
    success: true,
    message: 'Nursing note & vitals recorded.',
    data: { admission: { ...ad.toObject(), billingSummary: calcAdmissionTotals(ad) } },
  });
});

export const addAdmissionCharge = asyncHandler(async (req, res) => {
  const ad = await Models.Admission.findById(req.params.id);
  if (!ad) throw new ApiError(404, 'Admission record not found', 'NOT_FOUND');

  const { category = 'MEDICINE', description, quantity = 1, unitPrice = 0 } = req.body;
  if (!description?.trim()) throw new ApiError(400, 'Description is required.', 'VALIDATION_ERROR');

  const qty = Math.max(0.1, Number(quantity || 1));
  const rate = Math.max(0, Number(unitPrice || 0));
  const total = Math.round(qty * rate);

  ad.charges.push({
    category,
    description: description.trim(),
    quantity: qty,
    unitPrice: rate,
    total,
    addedByName: req.user.fullName,
    addedBy: req.user._id,
    addedAt: new Date(),
  });
  await ad.save();

  res.status(201).json({
    success: true,
    message: `Added ₹${total} (${category}) to patient's admission bill.`,
    data: { admission: { ...ad.toObject(), billingSummary: calcAdmissionTotals(ad) } },
  });
});

export const setAdmissionDiscount = asyncHandler(async (req, res) => {
  const ad = await Models.Admission.findById(req.params.id);
  if (!ad) throw new ApiError(404, 'Admission record not found', 'NOT_FOUND');

  const { amount = 0, percent = 0, reason = '' } = req.body;
  ad.doctorDiscount = {
    amount: Math.max(0, Number(amount || 0)),
    percent: Math.max(0, Math.min(100, Number(percent || 0))),
    reason: String(reason || '').trim(),
    givenByName: req.user.fullName,
    givenBy: req.user._id,
  };
  await ad.save();

  res.json({
    success: true,
    message: 'Doctor discount updated for final billing.',
    data: { admission: { ...ad.toObject(), billingSummary: calcAdmissionTotals(ad) } },
  });
});

export const dischargeAdmission = asyncHandler(async (req, res) => {
  const ad = await Models.Admission.findById(req.params.id);
  if (!ad) throw new ApiError(404, 'Admission record not found', 'NOT_FOUND');
  if (ad.status === 'DISCHARGED') {
    throw new ApiError(400, 'Patient is already discharged.', 'ALREADY_DISCHARGED');
  }

  ad.dischargedAt = new Date();
  ad.status = 'DISCHARGED';
  ad.dischargeSummary = String(req.body.dischargeSummary || ad.dischargeSummary || '').trim();

  const summary = calcAdmissionTotals(ad);
  const items = [
    {
      description: `Room Charges — ${ad.wardName} ${ad.roomNumber} (${summary.days} day${summary.days > 1 ? 's' : ''})`.trim(),
      quantity: summary.days,
      unitPrice: summary.dailyRate,
      taxRate: 0,
      total: summary.roomCharge,
    },
    ...(ad.charges || []).map((c) => ({
      description: `${c.category}: ${c.description}`,
      quantity: c.quantity,
      unitPrice: c.unitPrice,
      taxRate: 0,
      total: c.total,
    })),
  ];

  const billNumber = await generateCode('INV', Models.Bill, 'billNumber');
  const bill = await Models.Bill.create({
    hospital: ad.hospital,
    billNumber,
    patient: ad.patient,
    admission: ad._id,
    sourceModule: ad.admissionType === 'EMERGENCY' ? 'EMERGENCY' : 'IPD',
    items,
    subtotal: summary.subtotal,
    discount: summary.discount,
    discountReason: ad.doctorDiscount?.reason || '',
    discountBy: ad.doctorDiscount?.givenByName || '',
    taxAmount: 0,
    totalAmount: summary.netTotal,
    paidAmount: 0,
    balanceAmount: summary.netTotal,
    status: summary.netTotal === 0 ? 'PAID' : 'UNPAID',
    issuedBy: req.user._id,
  });

  ad.finalBill = bill._id;
  await ad.save();

  res.json({
    success: true,
    message: `Patient discharged! Final bill ${bill.billNumber} (₹${bill.totalAmount}) sent to Reception.`,
    data: { admission: { ...ad.toObject(), billingSummary: summary }, bill },
  });
});

// ---------- Billing & Payments ----------
export const listBills = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'PATIENT') {
    const mine = await getMyPatient(req.user._id);
    if (!mine) return res.json({ success: true, data: { bills: [] } });
    filter.patient = mine._id;
  }

  const bills = await Models.Bill.find(filter)
    .populate('patient', 'firstName lastName mrn phone')
    .populate({ path: 'consultation', populate: { path: 'doctor', populate: { path: 'user', select: 'fullName' } } })
    .populate('admission', 'admissionNumber wardName roomNumber bedNumber')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, data: { bills } });
});

export const collectBillPayment = asyncHandler(async (req, res) => {
  const bill = await Models.Bill.findById(req.params.id);
  if (!bill) throw new ApiError(404, 'Invoice not found', 'NOT_FOUND');

  const amount = Number(req.body.amount || 0);
  const method = req.body.method || 'CASH';
  const referenceNumber = String(req.body.referenceNumber || '').trim();

  if (amount <= 0) throw new ApiError(400, 'Please enter a valid payment amount.', 'INVALID_AMOUNT');
  if (amount > bill.balanceAmount) {
    throw new ApiError(400, `Amount exceeds pending balance of ₹${bill.balanceAmount}.`, 'OVERPAYMENT');
  }

  const receiptNumber = await generateCode('RCP', Models.Payment, 'receiptNumber');
  const payment = await Models.Payment.create({
    hospital: bill.hospital,
    receiptNumber,
    bill: bill._id,
    patient: bill.patient,
    amount,
    method,
    referenceNumber,
    type: 'PAYMENT',
    receivedBy: req.user._id,
  });

  bill.paidAmount += amount;
  bill.balanceAmount = Math.max(0, bill.totalAmount - bill.paidAmount);
  bill.status = bill.balanceAmount === 0 ? 'PAID' : 'PARTIAL';
  await bill.save();

  res.status(201).json({
    success: true,
    message: `Payment ₹${amount} received (${receiptNumber}).`,
    data: { bill, payment },
  });
});

export const getPrintableBill = asyncHandler(async (req, res) => {
  const bill = await Models.Bill.findById(req.params.id)
    .populate('patient', 'firstName lastName mrn phone gender bloodGroup address')
    .populate({ path: 'consultation', populate: { path: 'doctor', populate: [{ path: 'user', select: 'fullName' }, { path: 'department', select: 'name' }] } })
    .populate({ path: 'admission', populate: { path: 'attendingDoctor', populate: { path: 'user', select: 'fullName' } } })
    .lean();
  if (!bill) throw new ApiError(404, 'Invoice not found', 'NOT_FOUND');

  if (req.user.role === 'PATIENT') {
    const mine = await getMyPatient(req.user._id);
    if (!mine || String(bill.patient?._id) !== String(mine._id)) {
      throw new ApiError(403, 'You can only view your own invoices.', 'FORBIDDEN_PRIVACY');
    }
  }

  const [hospital, payments] = await Promise.all([
    Models.Hospital.findOne({ isPrimary: true }).select('name code contact address branding registrationNumber').lean(),
    Models.Payment.find({ bill: bill._id }).sort({ paidAt: -1 }).lean(),
  ]);

  res.json({ success: true, data: { hospital, bill, payments } });
});
