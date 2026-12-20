import { AuditLog } from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination, paginatedResponse } from '../utils/pagination.js';

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const { status = '', module = '', search = '' } = req.query;

  const filter = {};
  if (status) filter.status = String(status).toUpperCase();
  if (module) filter.module = String(module).toLowerCase();
  if (search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ action: regex }, { summary: regex }, { actorEmail: regex }];
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: paginatedResponse({ items, total, page, limit }),
  });
});
