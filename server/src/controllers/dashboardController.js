import * as Models from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getActiveModulesForRole } from '../services/moduleService.js';

export const getRoleDashboardSummary = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const activeModules = await getActiveModulesForRole(role);

  const [
    patients,
    doctors,
    employees,
    appointments,
    admissions,
    pendingLabs,
    pendingRadiology,
    lowStockMedicines,
    unreadNotifications,
    recentAudits,
  ] = await Promise.all([
    Models.Patient.countDocuments(),
    Models.Doctor.countDocuments(),
    Models.Employee.countDocuments(),
    Models.Appointment.countDocuments(),
    Models.Admission.countDocuments({ status: 'ADMITTED' }),
    Models.LabOrder.countDocuments({ status: { $in: ['ORDERED', 'IN_PROGRESS'] } }),
    Models.RadiologyOrder.countDocuments({ status: { $in: ['ORDERED', 'SCHEDULED'] } }),
    Models.Medicine.countDocuments({ $expr: { $lte: ['$stockQuantity', '$reorderLevel'] } }),
    Models.Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ['SUPERADMIN', 'HOSPITAL_ADMIN'].includes(role)
      ? Models.AuditLog.find().sort({ createdAt: -1 }).limit(6).lean()
      : Models.AuditLog.find({ actor: req.user._id }).sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  let stats = [];
  if (role === 'PATIENT') {
    const patientProfile = await Models.Patient.findOne({ user: req.user._id }).lean();
    const myAppointments = patientProfile
      ? await Models.Appointment.countDocuments({ patient: patientProfile._id })
      : 0;
    const myBills = patientProfile
      ? await Models.Bill.countDocuments({ patient: patientProfile._id, status: { $in: ['UNPAID', 'PARTIAL'] } })
      : 0;
    const myReports = patientProfile
      ? await Models.LabOrder.countDocuments({ patient: patientProfile._id, status: 'VERIFIED' })
      : 0;

    stats = [
      { key: 'my_appointments', label: 'My Appointments', value: myAppointments, tone: 'teal' },
      { key: 'my_reports', label: 'Ready Lab Reports', value: myReports, tone: 'sky' },
      { key: 'pending_bills', label: 'Pending Bills', value: myBills, tone: 'amber' },
      { key: 'notifications', label: 'New Messages', value: unreadNotifications, tone: 'indigo' },
    ];
  } else if (role === 'DOCTOR') {
    stats = [
      { key: 'appointments', label: "Today's Appointments", value: appointments, tone: 'teal' },
      { key: 'patients', label: 'Total Patients', value: patients, tone: 'sky' },
      { key: 'admissions', label: 'Admitted Patients', value: admissions, tone: 'indigo' },
      { key: 'pending_labs', label: 'Pending Lab Results', value: pendingLabs, tone: 'amber' },
    ];
  } else if (role === 'PHARMACIST') {
    const totalMeds = await Models.Medicine.countDocuments();
    stats = [
      { key: 'medicines', label: 'Medicines in Stock', value: totalMeds, tone: 'teal' },
      { key: 'low_stock', label: 'Low Stock Alerts', value: lowStockMedicines, tone: 'rose' },
      { key: 'patients', label: 'Patients Served', value: patients, tone: 'sky' },
      { key: 'notifications', label: 'New Alerts', value: unreadNotifications, tone: 'amber' },
    ];
  } else if (['LAB_TECH', 'RADIOLOGIST'].includes(role)) {
    stats = [
      { key: 'pending_labs', label: 'Pending Lab Tests', value: pendingLabs, tone: 'teal' },
      { key: 'pending_rad', label: 'Pending Scans', value: pendingRadiology, tone: 'sky' },
      { key: 'patients', label: 'Total Patients', value: patients, tone: 'indigo' },
      { key: 'notifications', label: 'New Alerts', value: unreadNotifications, tone: 'amber' },
    ];
  } else {
    stats = [
      { key: 'patients', label: 'Registered Patients', value: patients, tone: 'teal' },
      { key: 'appointments', label: 'Appointments', value: appointments, tone: 'sky' },
      { key: 'admissions', label: 'Admitted Patients', value: admissions, tone: 'indigo' },
      { key: 'doctors_staff', label: 'Doctors & Staff', value: doctors + employees, tone: 'amber' },
    ];
  }

  // Pull upcoming/recent items tailored for doctors & patients
  const recentNotifications = await Models.Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.json({
    success: true,
    data: {
      role,
      stats,
      activeModuleCount: activeModules.length,
      activeModules,
      unreadNotifications,
      recentNotifications,
      recentActivity: recentAudits,
    },
  });
});

/**
 * Returns real MongoDB records shaped for non-technical, doctor-friendly tables.
 * Enforces patient privacy when the logged-in user is a PATIENT.
 */
export const getModuleWorkspaceOverview = asyncHandler(async (req, res) => {
  const mod = req.activeModule;
  const isPatient = req.user.role === 'PATIENT';
  const myPatient = isPatient ? await Models.Patient.findOne({ user: req.user._id }).lean() : null;
  const patientScope = isPatient ? { patient: myPatient?._id || null } : {};

  let columns = [];
  let rows = [];
  let summaryNote = '';
  let recordCount = 0;

  const fullPt = (p) => (p ? `${p.firstName} ${p.lastName}` : '—');
  const docName = (d) => d?.user?.fullName || '—';
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
  const fmtMoney = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  switch (mod.key) {
    case 'hospital_admin': {
      const items = await Models.Department.find().sort({ name: 1 }).limit(30).lean();
      recordCount = await Models.Department.countDocuments();
      summaryNote = 'Active hospital departments and locations.';
      columns = ['Department', 'Code', 'Type', 'Location', 'Status'];
      rows = items.map((d) => ({
        id: d._id,
        cells: [d.name, d.code, d.type.replace(/_/g, ' '), d.location || '—', { badge: d.isActive ? 'Active' : 'Inactive', tone: d.isActive ? 'emerald' : 'slate' }],
      }));
      break;
    }
    case 'patients': {
      const filter = isPatient ? { _id: myPatient?._id || null } : {};
      const items = await Models.Patient.find(filter).sort({ createdAt: -1 }).limit(30).lean();
      recordCount = await Models.Patient.countDocuments(filter);
      summaryNote = isPatient ? 'Your personal medical profile.' : 'Registered patients with blood group and known allergies.';
      columns = ['Patient ID', 'Name', 'Gender', 'Blood Group', 'Phone', 'Conditions / Allergies'];
      rows = items.map((p) => ({
        id: p._id,
        cells: [
          p.mrn,
          fullPt(p),
          p.gender,
          { badge: p.bloodGroup || '—', tone: 'sky' },
          p.phone,
          [...(p.chronicConditions || []), ...(p.allergies || []).map((a) => `Allergy: ${a}`)].join(', ') || 'None noted',
        ],
      }));
      break;
    }
    case 'doctors': {
      const items = await Models.Doctor.find()
        .populate('user', 'fullName email phone')
        .populate('department', 'name')
        .limit(30)
        .lean();
      recordCount = await Models.Doctor.countDocuments();
      summaryNote = 'Consulting doctors, departments, and OPD consultation fees.';
      columns = ['Doctor', 'Department', 'Specialization', 'Experience', 'Fee', 'Status'];
      rows = items.map((d) => ({
        id: d._id,
        cells: [
          docName(d),
          d.department?.name || '—',
          d.specialization,
          `${d.experienceYears || 0} yrs`,
          fmtMoney(d.consultationFee),
          { badge: d.isAvailable ? 'Available' : 'Unavailable', tone: d.isAvailable ? 'emerald' : 'slate' },
        ],
      }));
      break;
    }
    case 'appointments':
    case 'opd': {
      const baseFilter = mod.key === 'opd' ? { type: 'OPD', ...patientScope } : patientScope;
      const items = await Models.Appointment.find(baseFilter)
        .populate('patient', 'firstName lastName mrn')
        .populate({ path: 'doctor', populate: { path: 'user', select: 'fullName' } })
        .sort({ appointmentDate: -1, tokenNumber: 1 })
        .limit(30)
        .lean();
      recordCount = await Models.Appointment.countDocuments(baseFilter);
      summaryNote = mod.key === 'opd' ? 'Outpatient queue tokens and consultation status.' : 'Upcoming and recent clinic appointments.';
      columns = ['Token', 'Date & Time', 'Patient', 'Doctor', 'Visit Reason', 'Status'];
      rows = items.map((a) => ({
        id: a._id,
        cells: [
          a.tokenNumber ? `#${a.tokenNumber}` : '—',
          `${fmtDate(a.appointmentDate)} · ${a.slotTime}`,
          fullPt(a.patient),
          docName(a.doctor),
          a.reason || 'General check-up',
          {
            badge: a.status.replace(/_/g, ' '),
            tone: a.status === 'COMPLETED' ? 'emerald' : a.status === 'IN_CONSULTATION' ? 'sky' : a.status === 'CHECKED_IN' ? 'teal' : 'amber',
          },
        ],
      }));
      break;
    }
    case 'ipd':
    case 'emergency': {
      const filter = mod.key === 'emergency' ? { admissionType: 'EMERGENCY', ...patientScope } : patientScope;
      const items = await Models.Admission.find(filter)
        .populate('patient', 'firstName lastName mrn')
        .populate({ path: 'attendingDoctor', populate: { path: 'user', select: 'fullName' } })
        .sort({ admittedAt: -1 })
        .limit(30)
        .lean();
      recordCount = await Models.Admission.countDocuments(filter);
      summaryNote = mod.key === 'emergency' ? 'Active emergency and trauma cases.' : 'Ward occupancy, bed assignments, and discharge status.';
      columns = ['Admission No.', 'Patient', 'Ward / Bed', 'Doctor', 'Condition / Diagnosis', 'Status'];
      rows = items.map((ad) => ({
        id: ad._id,
        cells: [
          ad.admissionNumber,
          fullPt(ad.patient),
          `${ad.wardName || '—'} · ${ad.roomNumber || ''} ${ad.bedNumber || ''}`.trim(),
          docName(ad.attendingDoctor),
          ad.diagnosis || '—',
          { badge: ad.status, tone: ad.status === 'ADMITTED' ? 'amber' : 'emerald' },
        ],
      }));
      break;
    }
    case 'nursing':
    case 'ot': {
      const filter = mod.key === 'ot' ? { recordType: 'OT_NOTE' } : { recordType: { $in: ['NURSING_NOTE', 'VITALS'] } };
      const items = await Models.MedicalRecord.find(filter)
        .populate('patient', 'firstName lastName')
        .populate({ path: 'doctor', populate: { path: 'user', select: 'fullName' } })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      recordCount = await Models.MedicalRecord.countDocuments(filter);
      summaryNote = mod.key === 'ot' ? 'Operation theatre notes and pre-op checklists.' : 'Latest bedside vitals and nursing observations.';
      columns = ['Date', 'Patient', 'Doctor', 'Type', 'Vitals / Summary'];
      rows = items.map((r) => ({
        id: r._id,
        cells: [
          fmtDate(r.createdAt),
          fullPt(r.patient),
          docName(r.doctor),
          r.recordType.replace(/_/g, ' '),
          r.vitals?.bloodPressure
            ? `BP ${r.vitals.bloodPressure}, HR ${r.vitals.heartRate || '—'}, SpO₂ ${r.vitals.spo2 || '—'}%`
            : r.notes || r.diagnosis || '—',
        ],
      }));
      break;
    }
    case 'pharmacy': {
      const items = await Models.Medicine.find().sort({ stockQuantity: 1 }).limit(30).lean();
      recordCount = await Models.Medicine.countDocuments();
      summaryNote = 'Current medicine stock, batch expiry dates, and low-stock warnings.';
      columns = ['Medicine', 'Category', 'Batch', 'Expiry', 'Stock', 'MRP', 'Status'];
      rows = items.map((m) => {
        const low = m.stockQuantity <= m.reorderLevel;
        return {
          id: m._id,
          cells: [
            m.name,
            m.category,
            m.batchNumber || '—',
            fmtDate(m.expiryDate),
            `${m.stockQuantity} ${m.unit}s`,
            fmtMoney(m.sellingPrice),
            { badge: low ? 'Low Stock' : 'In Stock', tone: low ? 'rose' : 'emerald' },
          ],
        };
      });
      break;
    }
    case 'inventory': {
      const items = await Models.Inventory.find().sort({ quantity: 1 }).limit(30).lean();
      recordCount = await Models.Inventory.countDocuments();
      summaryNote = 'Medical consumables, ward supplies, and hospital equipment.';
      columns = ['Item', 'Category', 'Location', 'Quantity', 'Unit Cost', 'Status'];
      rows = items.map((i) => {
        const low = i.quantity <= i.reorderLevel;
        return {
          id: i._id,
          cells: [
            i.name,
            i.category.replace(/_/g, ' '),
            i.location || '—',
            `${i.quantity} ${i.unit}s`,
            fmtMoney(i.unitCost),
            { badge: low ? 'Reorder Soon' : 'Available', tone: low ? 'amber' : 'emerald' },
          ],
        };
      });
      break;
    }
    case 'laboratory': {
      const items = await Models.LabOrder.find(patientScope)
        .populate('patient', 'firstName lastName')
        .populate({ path: 'orderedBy', populate: { path: 'user', select: 'fullName' } })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      recordCount = await Models.LabOrder.countDocuments(patientScope);
      summaryNote = 'Diagnostic lab test requests and report readiness.';
      columns = ['Order No.', 'Patient', 'Requested By', 'Tests', 'Priority', 'Status'];
      rows = items.map((l) => ({
        id: l._id,
        cells: [
          l.orderNumber,
          fullPt(l.patient),
          docName(l.orderedBy),
          (l.tests || []).map((t) => t.name).join(', ') || '—',
          { badge: l.priority, tone: l.priority === 'URGENT' || l.priority === 'STAT' ? 'rose' : 'slate' },
          { badge: l.status === 'VERIFIED' ? 'Report Ready' : l.status.replace(/_/g, ' '), tone: l.status === 'VERIFIED' ? 'emerald' : 'amber' },
        ],
      }));
      break;
    }
    case 'radiology': {
      const items = await Models.RadiologyOrder.find(patientScope)
        .populate('patient', 'firstName lastName')
        .populate({ path: 'orderedBy', populate: { path: 'user', select: 'fullName' } })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      recordCount = await Models.RadiologyOrder.countDocuments(patientScope);
      summaryNote = 'X-Ray, Ultrasound, CT, and MRI imaging requests and reports.';
      columns = ['Order No.', 'Patient', 'Scan Type', 'Area', 'Findings', 'Status'];
      rows = items.map((r) => ({
        id: r._id,
        cells: [
          r.orderNumber,
          fullPt(r.patient),
          r.modality,
          r.bodyPart || '—',
          r.impression || r.findings || 'Awaiting scan',
          { badge: r.status === 'VERIFIED' ? 'Report Ready' : r.status, tone: r.status === 'VERIFIED' ? 'emerald' : 'sky' },
        ],
      }));
      break;
    }
    case 'billing': {
      const items = await Models.Bill.find(patientScope)
        .populate('patient', 'firstName lastName')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      recordCount = await Models.Bill.countDocuments(patientScope);
      summaryNote = 'Patient invoices, received payments, and outstanding balances.';
      columns = ['Invoice No.', 'Patient', 'Department', 'Total', 'Paid', 'Balance', 'Status'];
      rows = items.map((b) => ({
        id: b._id,
        cells: [
          b.billNumber,
          fullPt(b.patient),
          b.sourceModule,
          fmtMoney(b.totalAmount),
          fmtMoney(b.paidAmount),
          fmtMoney(b.balanceAmount),
          { badge: b.status, tone: b.status === 'PAID' ? 'emerald' : b.status === 'PARTIAL' ? 'amber' : 'rose' },
        ],
      }));
      break;
    }
    case 'hr': {
      const items = await Models.Employee.find().populate('department', 'name').sort({ fullName: 1 }).limit(30).lean();
      recordCount = await Models.Employee.countDocuments();
      summaryNote = 'Hospital staff directory and departments.';
      columns = ['Staff ID', 'Name', 'Designation', 'Department', 'Phone', 'Status'];
      rows = items.map((e) => ({
        id: e._id,
        cells: [e.employeeCode, e.fullName, e.designation, e.department?.name || '—', e.phone || '—', { badge: e.status, tone: 'emerald' }],
      }));
      break;
    }
    case 'attendance': {
      const items = await Models.Attendance.find().populate('employee', 'fullName designation').sort({ date: -1 }).limit(30).lean();
      recordCount = await Models.Attendance.countDocuments();
      summaryNote = "Daily staff check-in records.";
      columns = ['Date', 'Staff Member', 'Designation', 'Check-In', 'Status'];
      rows = items.map((a) => ({
        id: a._id,
        cells: [
          fmtDate(a.date),
          a.employee?.fullName || '—',
          a.employee?.designation || '—',
          a.checkIn ? new Date(a.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
          { badge: a.status, tone: a.status === 'PRESENT' ? 'emerald' : 'amber' },
        ],
      }));
      break;
    }
    case 'shifts': {
      const items = await Models.Shift.find().sort({ startTime: 1 }).limit(20).lean();
      recordCount = await Models.Shift.countDocuments();
      summaryNote = 'Daily duty shift schedules across wards and departments.';
      columns = ['Shift Name', 'Type', 'Start Time', 'End Time', 'Status'];
      rows = items.map((s) => ({
        id: s._id,
        cells: [s.name, s.type, s.startTime, s.endTime, { badge: s.isActive ? 'Active' : 'Inactive', tone: 'emerald' }],
      }));
      break;
    }
    case 'payroll': {
      const items = await Models.Payroll.find().populate('employee', 'fullName designation').sort({ createdAt: -1 }).limit(30).lean();
      recordCount = await Models.Payroll.countDocuments();
      summaryNote = 'Monthly staff salary summary and payment status.';
      columns = ['Staff Member', 'Period', 'Basic', 'Allowances', 'Deductions', 'Net Salary', 'Status'];
      rows = items.map((p) => ({
        id: p._id,
        cells: [
          p.employee?.fullName || '—',
          `${p.periodMonth}/${p.periodYear}`,
          fmtMoney(p.basicSalary),
          fmtMoney(p.allowances),
          fmtMoney(p.deductions),
          fmtMoney(p.netPay),
          { badge: p.status, tone: p.status === 'PAID' ? 'emerald' : 'sky' },
        ],
      }));
      break;
    }
    case 'notifications': {
      const items = await Models.Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
      recordCount = await Models.Notification.countDocuments({ recipient: req.user._id });
      summaryNote = 'Your recent reminders and hospital alerts.';
      columns = ['Date', 'Title', 'Message', 'Type'];
      rows = items.map((n) => ({
        id: n._id,
        cells: [fmtDate(n.createdAt), n.title, n.message, { badge: n.type.replace(/_/g, ' '), tone: n.type === 'ALERT' ? 'rose' : 'teal' }],
      }));
      break;
    }
    default: {
      summaryNote = 'Overview for this hospital department.';
      recordCount = 0;
      columns = [];
      rows = [];
    }
  }

  res.json({
    success: true,
    data: {
      module: mod,
      recordCount,
      summaryNote,
      columns,
      rows,
    },
  });
});
