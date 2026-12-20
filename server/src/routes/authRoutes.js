import { Router } from 'express';
import { login, refresh, logout, me, changePassword } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { loginValidator, changePasswordValidator } from '../validators/authValidators.js';

const router = Router();

router.post('/login', authLimiter, loginValidator, validate, login);
router.post('/refresh', authLimiter, refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post('/change-password', authenticate, changePasswordValidator, validate, changePassword);

export default router;
