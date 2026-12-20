import { validationResult } from 'express-validator';
import { ApiError } from './errorHandler.js';

export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  const errors = result.array().map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));
  return next(new ApiError(400, errors[0]?.message || 'Validation failed', 'VALIDATION_ERROR', errors));
}
