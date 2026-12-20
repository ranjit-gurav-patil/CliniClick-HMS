import { Router } from 'express';
import { listRoles, listPermissions, updateRolePermissions } from '../controllers/roleController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate, allowOnlyAfterPasswordChange, requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'));

router.get('/', listRoles);
router.get('/permissions', listPermissions);
router.put('/:id/permissions', requireRoles('SUPERADMIN'), updateRolePermissions);

export default router;
