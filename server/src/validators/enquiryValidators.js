import { body, param } from 'express-validator';

export const createEnquiryValidator = [
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Please enter your name'),
  body('email').trim().isEmail().withMessage('Please enter a valid work email').normalizeEmail(),
  body('phone').optional().trim().isLength({ max: 32 }),
  body('hospitalName').trim().isLength({ min: 2, max: 160 }).withMessage('Hospital or clinic name is required'),
  body('bedCapacity').optional().trim().isLength({ max: 40 }),
  body('message').optional().trim().isLength({ max: 1500 }),
];

export const updateEnquiryValidator = [
  param('id').isMongoId().withMessage('Invalid enquiry ID'),
  body('status').optional().isIn(['NEW', 'CONTACTED', 'DEMO_SCHEDULED', 'CLOSED']),
  body('notes').optional().trim().isLength({ max: 1000 }),
];
