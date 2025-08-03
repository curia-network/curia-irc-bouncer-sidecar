import Joi from 'joi';

/**
 * Validation schema for creating IRC users
 */
export const createUserSchema = Joi.object({
  ircUsername: Joi.string()
    .pattern(/^[^\s@\x00-\x1F\x7F]+$/)
    .min(3)
    .max(32)
    .required()
    .description('IRC username (IRC RFC 2812 compliant - excludes only spaces, @, and control chars, 3-32 characters)'),
    
  ircPassword: Joi.string()
    .min(8)
    .max(128)
    .required()
    .description('IRC password (8-128 characters)'),
    
  nickname: Joi.string()
    .pattern(/^[a-zA-Z\[\]\\`_^{|}][a-zA-Z0-9\[\]\\`_^{|}\-]*$/)
    .min(1)
    .max(32)
    .required()
    .description('IRC nickname (RFC 2812 compliant - starts with letter/special, contains letters/numbers/IRC special chars, 1-32 characters)'),
    
  realname: Joi.string()
    .min(1)
    .max(64)
    .required()
    .description('Real name (1-64 characters)')
});

/**
 * Validation schema for updating user passwords
 */
export const updateUserSchema = Joi.object({
  ircPassword: Joi.string()
    .min(8)
    .max(128)
    .required()
    .description('New IRC password (8-128 characters)')
});

/**
 * Validation schema for creating IRC networks
 */
export const createNetworkSchema = Joi.object({
  ircUsername: Joi.string()
    .pattern(/^[^\s@\x00-\x1F\x7F]+$/)
    .min(3)
    .max(32)
    .required()
    .description('IRC username (IRC RFC 2812 compliant - excludes only spaces, @, and control chars, 3-32 characters)'),
    
  nickname: Joi.string()
    .pattern(/^[a-zA-Z\[\]\\`_^{|}][a-zA-Z0-9\[\]\\`_^{|}\-]*$/)
    .min(1)
    .max(32)
    .required()
    .description('IRC nickname (RFC 2812 compliant - starts with letter/special, contains letters/numbers/IRC special chars, 1-32 characters)')
});

/**
 * Common error responses
 */
export const errorSchemas = {
  unauthorized: {
    error: 'Unauthorized',
    message: 'Valid authentication required'
  },
  
  validation: {
    error: 'Validation failed',
    message: 'Request body validation errors',
    details: []
  },
  
  serverError: {
    error: 'Internal server error',
    message: 'Something went wrong'
  }
};