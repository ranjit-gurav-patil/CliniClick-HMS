import { Router } from 'express';
import { listUsers, createUser, updateUser, deactivateUser } from '../controllers/userController.js';
import { authenticate, allowOnlyAfterPasswordChange } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { createUserValidator, updateUserValidator } from '../validators/userValidators.js';

const router = Router();

router.use(authenticate, allowOnlyAfterPasswordChange, requireRoles('SUPERADMIN', 'HOSPITAL_ADMIN'));

router.get('/', listUsers);
router.post('/', createUserValidator, validate, createUser);
router.patch('/:id', updateUserValidator, validate, updateUser);
router.delete('/:id', requireRoles('SUPERADMIN'), deactivateUser);

export default router;
