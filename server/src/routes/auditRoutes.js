import { Router } from 'express';
import { listAuditLogs } from '../controllers/auditController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { requireModule } from '../middleware/moduleGuard.js';

const router = Router();

router.use(
  authenticate,
  allowOnlyAfterPasswordChange,
  requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'),
  requireModule('audit_security')
);

router.get('/', listAuditLogs);

export default router;
