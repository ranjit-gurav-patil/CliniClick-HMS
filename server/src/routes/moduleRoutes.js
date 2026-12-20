import { Router } from 'express';
import { getActiveModules, listModules, toggleModule, updateModule } from '../controllers/moduleController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { toggleModuleValidator, updateModuleValidator } from '../validators/moduleValidators.js';

const router = Router();

router.use(authenticate, allowOnlyAfterPasswordChange);

router.get('/active', getActiveModules);
router.get('/', requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'), listModules);
router.patch('/:key/toggle', requireRoles('SUPERADMIN'), toggleModuleValidator, validate, toggleModule);
router.patch('/:key', requireRoles('SUPERADMIN'), updateModuleValidator, validate, updateModule);

export default router;
