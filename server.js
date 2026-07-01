/**
 * "Student Palace" Microservice Express Entry Point
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { addLog } from './logger.js';
import { connectDB } from './db.js';

// Import Modular API Handlers from /api/ folder
import logsHandler from './api/palace/logs.js';
import mockStudentsHandler from './api/palace/mock-students.js';
import decryptAuditorHandler from './api/palace/decrypt-auditor.js';
import handshakeHandler from './api/palace/handshake.js';
import checkoutSecureHandler from './api/palace/checkout-secure.js';

const app = express();
const PORT = 3000;

// Enable CORS for frontend flexibility (Velo / Wix Studio fetch boundaries)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// -------------------------------------------------------------
// GLOBAL DIAGNOSTIC REQUEST TRACING MIDDLEWARE
// -------------------------------------------------------------
app.use((req, res, next) => {
  if (req.path.startsWith('/api/palace')) {
    const startTime = Date.now();
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    
    // Safely filter out authentication keys or raw secrets from logs
    const safeBody = { ...req.body };
    if (safeBody.encryptedKey) safeBody.encryptedKey = '[FILTERED]';
    if (safeBody.token) safeBody.token = '[FILTERED]';

    addLog('INFO', 'gateway', `Incoming ${req.method} ${req.path}`, {
      ip: clientIp,
      userAgent: req.headers['user-agent'],
      payload: Object.keys(safeBody).length > 0 ? safeBody : null
    });

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      addLog('INFO', 'gateway', `Completed ${req.method} ${req.path} with Status ${res.statusCode} in ${duration}ms`);
    });
  }
  next();
});

// -------------------------------------------------------------
// CORE & DIAGNOSTIC MODULAR API ROUTES
// -------------------------------------------------------------

// Retrieve in-memory log audit log traces
app.get('/api/palace/logs', logsHandler);

// Retrieve reference student keys to simplify UI interaction testing
app.get('/api/palace/mock-students', mockStudentsHandler);

// Cryptographic Auditor: Allows developers to verify Base64 tokens
app.post('/api/palace/decrypt-auditor', decryptAuditorHandler);

// Verify Cache / Retrieve User Fallback Handshake
app.post('/api/palace/handshake', handshakeHandler);

// Order Generation, Encryption & Storage
app.post('/api/palace/checkout-secure', checkoutSecureHandler);

// -------------------------------------------------------------
// FRONTEND VITE INTEGRATION MIDDLEWARE
// -------------------------------------------------------------
async function bootstrap() {
  // Connect database (with standalone fallback)
  await connectDB();

  if (process.env.NODE_ENV !== "production") {
    addLog('INFO', 'system', 'Development environment detected. Bootstrapping Vite middleware pipeline...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    addLog('INFO', 'system', 'Production environment detected. Serving static assets from /dist.');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    addLog('INFO', 'system', `Student Palace microservice successfully listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch(err => {
  addLog('ERROR', 'system', 'Fatal crash during server startup pipeline bootstrapping.', err.stack);
});
