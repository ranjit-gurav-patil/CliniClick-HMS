import { Enquiry } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination, paginatedResponse } from '../utils/pagination.js';
import { recordAudit } from '../services/auditService.js';

export const createEnquiry = asyncHandler(async (req, res) => {
  const { fullName, email, phone = '', hospitalName, bedCapacity = '', message = '' } = req.body;

  const enquiry = await Enquiry.create({
    fullName,
    email,
    phone,
    hospitalName,
    bedCapacity,
    message,
    status: 'NEW',
    source: 'landing_page',
  });

  await recordAudit({
    req,
    action: 'PUBLIC_ENQUIRY_SUBMITTED',
    module: 'hospital_admin',
    resourceType: 'Enquiry',
    resourceId: enquiry._id,
    summary: `New enquiry from ${hospitalName} (${email})`,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out. Our Dysonway HMS implementation team will contact you shortly.',
    data: { id: enquiry._id, status: enquiry.status },
  });
});

export const listEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const { status = '' } = req.query;
  const filter = status ? { status: String(status).toUpperCase() } : {};

  const [items, total] = await Promise.all([
    Enquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Enquiry.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: paginatedResponse({ items, total, page, limit }),
  });
});

export const updateEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const enquiry = await Enquiry.findById(id);
  if (!enquiry) {
    throw new ApiError(404, 'Enquiry not found', 'ENQUIRY_NOT_FOUND');
  }

  if (req.body.status) enquiry.status = req.body.status;
  if (typeof req.body.notes === 'string') enquiry.notes = req.body.notes.trim();
  enquiry.assignedTo = req.user._id;
  await enquiry.save();

  res.json({
    success: true,
    message: 'Enquiry updated',
    data: { enquiry },
  });
});
