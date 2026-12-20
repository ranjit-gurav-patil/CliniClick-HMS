import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

export class ApiError extends Error {
  constructor(statusCode, message, code = 'API_ERROR', errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
    this.isOperational = true;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let errors = err.errors || [];

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RECORD';
    const fields = Object.keys(err.keyPattern || {});
    message = `A record with this ${fields.join(', ') || 'value'} already exists.`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier for field "${err.path}"`;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    message = err.name === 'TokenExpiredError' ? 'Session expired. Please refresh.' : 'Invalid authentication token.';
  }

  if (statusCode >= 500) {
    logger.error(message, {
      path: req.originalUrl,
      method: req.method,
      stack: env.isProduction ? undefined : err.stack,
    });
  }

  res.status(statusCode).json({
    success: false,
    code,
    message: statusCode >= 500 && env.isProduction ? 'Internal server error' : message,
    ...(errors.length ? { errors } : {}),
  });
}
