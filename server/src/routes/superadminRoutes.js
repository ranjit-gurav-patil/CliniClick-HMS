import { Router } from 'express';
import { getSuperadminOverview, getDetailedHealth, syncAllIndexes } from '../controllers/superadminController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate, allowOnlyAfterPasswordChange, requireRoles('SUPERADMIN'));

router.get('/overview', getSuperadminOverview);
router.get('/health', getDetailedHealth);
router.post('/db/sync-indexes', syncAllIndexes);

export default router;
