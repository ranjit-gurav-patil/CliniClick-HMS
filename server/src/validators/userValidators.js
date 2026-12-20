import { body, param } from 'express-validator';

export const createUserValidator = [
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').optional().trim().isLength({ max: 32 }),
  body('role').trim().notEmpty().withMessage('Role is required').toUpperCase(),
  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Temporary password must be at least 8 characters'),
  body('mustChangePassword').optional().isBoolean(),
  body('employeeCode').optional().trim().isLength({ max: 40 }),
];

export const updateUserValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('fullName').optional().trim().isLength({ min: 2, max: 120 }),
  body('phone').optional().trim().isLength({ max: 32 }),
  body('role').optional().trim().notEmpty().toUpperCase(),
  body('isActive').optional().isBoolean(),
  body('unlockAccount').optional().isBoolean(),
  body('mustChangePassword').optional().isBoolean(),
  body('resetPassword').optional().isString().isLength({ min: 8 }),
];
