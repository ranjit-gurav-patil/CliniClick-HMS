import { Router } from 'express';
import {
  getPublicBranding,
  getPublicShowcase,
  getHospitalSettings,
  updateHospitalSettings,
  uploadHospitalLogo,
  removeHospitalLogo,
} from '../controllers/hospitalController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';

const router = Router();

// Public hospital branding & showcase endpoints (Landing Page & Login Screen)
router.get('/public-branding', getPublicBranding);
router.get('/public-showcase', getPublicShowcase);

// Protected Hospital Admin / Superadmin Branding & Settings endpoints
router.use(authenticate, allowOnlyAfterPasswordChange, requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'));

router.get('/settings', getHospitalSettings);
router.put('/settings', updateHospitalSettings);
router.post('/logo', uploadHospitalLogo);
router.delete('/logo', removeHospitalLogo);

export default router;
