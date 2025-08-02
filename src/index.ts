import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { SojuAdminWrapper } from './soju-admin';
import { validateRequest, authMiddleware } from './middleware';
import { createUserSchema, updateUserSchema, createNetworkSchema } from './schemas';

const app = express();
const port = process.env.PORT || 3000;

// Initialize Soju admin wrapper
const sojuAdmin = new SojuAdminWrapper();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

// Auth middleware for all routes except health
app.use((req, res, next) => {
  if (req.path === '/health') {
    return next();
  }
  return authMiddleware(req, res, next);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'curia-irc-bouncer-sidecar'
  });
});

// API Routes

// Create IRC user
app.post('/api/users', validateRequest(createUserSchema), async (req, res) => {
  try {
    const { ircUsername, ircPassword, nickname, realname } = req.body;
    
    console.log('[Sidecar] Creating IRC user:', { ircUsername, nickname });
    
    const result = await sojuAdmin.createUser({
      ircUsername,
      ircPassword,
      nickname,
      realname
    });
    
    if (!result.success) {
      return res.status(500).json({
        error: 'Failed to create user',
        details: result.error
      });
    }
    
    res.json({
      success: true,
      message: 'User created successfully',
      output: result.output
    });
    
  } catch (error) {
    console.error('[Sidecar] Error creating user:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update IRC user password
app.put('/api/users/:username', validateRequest(updateUserSchema), async (req, res) => {
  try {
    const { username } = req.params;
    const { ircPassword } = req.body;
    
    console.log('[Sidecar] Updating IRC user password:', { username });
    
    const result = await sojuAdmin.updateUserPassword(username, ircPassword);
    
    if (!result.success) {
      return res.status(500).json({
        error: 'Failed to update user password',
        details: result.error
      });
    }
    
    res.json({
      success: true,
      message: 'User password updated successfully',
      output: result.output
    });
    
  } catch (error) {
    console.error('[Sidecar] Error updating user password:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create IRC network
app.post('/api/networks', validateRequest(createNetworkSchema), async (req, res) => {
  try {
    const { ircUsername, nickname } = req.body;
    
    console.log('[Sidecar] Creating IRC network:', { ircUsername, nickname });
    
    const result = await sojuAdmin.createNetwork({
      ircUsername,
      nickname
    });
    
    if (!result.success) {
      return res.status(500).json({
        error: 'Failed to create network',
        details: result.error
      });
    }
    
    res.json({
      success: true,
      message: 'Network created successfully',
      output: result.output
    });
    
  } catch (error) {
    console.error('[Sidecar] Error creating network:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Test sojuctl connectivity
app.get('/api/test', async (req, res) => {
  try {
    const result = await sojuAdmin.testConnection();
    
    res.json({
      success: result.success,
      message: result.success ? 'Soju admin connection working' : 'Soju admin connection failed',
      output: result.output,
      error: result.error
    });
    
  } catch (error) {
    console.error('[Sidecar] Error testing connection:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Error handling middleware
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Sidecar] Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Start server
app.listen(port, () => {
  console.log(`[Sidecar] Server running on port ${port}`);
  console.log(`[Sidecar] Health check: http://localhost:${port}/health`);
  console.log(`[Sidecar] Environment: ${process.env.NODE_ENV || 'development'}`);
});