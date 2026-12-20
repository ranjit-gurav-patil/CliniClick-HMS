import { body, param } from 'express-validator';

export const toggleModuleValidator = [
  param('key').trim().isLength({ min: 2, max: 60 }).withMessage('Valid module key is required'),
  body('isEnabled').isBoolean().withMessage('isEnabled must be a boolean'),
];

export const updateModuleValidator = [
  param('key').trim().isLength({ min: 2, max: 60 }),
  body('allowedRoles').optional().isArray().withMessage('allowedRoles must be an array'),
  body('featureFlags').optional().isObject().withMessage('featureFlags must be an object'),
  body('description').optional().isString().isLength({ max: 500 }),
];
