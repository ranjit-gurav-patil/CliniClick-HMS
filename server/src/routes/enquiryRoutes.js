import { Router } from 'express';
import { createEnquiry, listEnquiries, updateEnquiry } from '../controllers/enquiryController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { enquiryLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { createEnquiryValidator, updateEnquiryValidator } from '../validators/enquiryValidators.js';

const router = Router();

// Public submission from Dysonway HMS landing page
router.post('/', enquiryLimiter, createEnquiryValidator, validate, createEnquiry);

// Admin enquiry inbox
router.get('/', authenticate, allowOnlyAfterPasswordChange, requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'), listEnquiries);
router.patch(
  '/:id',
  authenticate,
  allowOnlyAfterPasswordChange,
  requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'),
  updateEnquiryValidator,
  validate,
  updateEnquiry
);

export default router;
