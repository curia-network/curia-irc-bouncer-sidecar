import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

/**
 * Authentication middleware
 * Validates the Bearer token in the Authorization header
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const expectedToken = process.env.SOJU_ADMIN_API_TOKEN;

  // Check if token is configured
  if (!expectedToken) {
    console.error('[Auth] SOJU_ADMIN_API_TOKEN not configured');
    return res.status(500).json({
      error: 'Server configuration error',
      message: 'Authentication not properly configured'
    });
  }

  // Check if authorization header is present
  if (!authHeader) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authorization header required'
    });
  }

  // Check if it's a Bearer token
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer') {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Bearer token required'
    });
  }

  // Validate token
  if (!token || token !== expectedToken) {
    console.warn('[Auth] Invalid token attempt:', {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString()
    });
    
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid token'
    });
  }

  // Token is valid, proceed
  console.log('[Auth] Authenticated request:', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    timestamp: new Date().toISOString()
  });

  next();
}

/**
 * Request validation middleware factory
 * Creates a middleware that validates request body against a Joi schema
 */
export function validateRequest(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      console.warn('[Validation] Request validation failed:', {
        path: req.path,
        method: req.method,
        errors: validationErrors,
        timestamp: new Date().toISOString()
      });

      return res.status(400).json({
        error: 'Validation failed',
        message: 'Request body validation errors',
        details: validationErrors
      });
    }

    // Replace request body with validated/sanitized version
    req.body = value;
    next();
  };
}

/**
 * Error handling middleware
 */
export function errorHandler(error: Error, req: Request, res: Response, next: NextFunction) {
  console.error('[Error] Unhandled error:', {
    error: error.message,
    stack: error.stack,
    method: req.method,
    path: req.path,
    timestamp: new Date().toISOString()
  });

  // Don't leak error details in production
  const isProduction = process.env.NODE_ENV === 'production';
  
  res.status(500).json({
    error: 'Internal server error',
    message: isProduction ? 'Something went wrong' : error.message,
    timestamp: new Date().toISOString()
  });
}