import { Router } from 'express';
import { getRoleDashboardSummary, getModuleWorkspaceOverview } from '../controllers/dashboardController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireModule } from '../middleware/moduleGuard.js';

const router = Router();

router.use(authenticate, allowOnlyAfterPasswordChange);

router.get('/summary', getRoleDashboardSummary);
router.get('/modules/:moduleKey', (req, res, next) => {
  return requireModule(req.params.moduleKey)(req, res, next);
}, getModuleWorkspaceOverview);

export default router;
