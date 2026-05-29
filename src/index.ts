/**
 * Hammel w Engez - Backend API Server
 *
 * Handles video extraction and downloading from ANY platform:
 * - YouTube via youtubei.js (pure JS, fast)
 * - ALL other platforms via yt-dlp (1800+ platforms supported)
 * - Proxy file streaming to avoid CORS issues
 *
 * Deploy on Railway
 */

import express from 'express';
import cors from 'cors';

import healthRouter from './routes/health.js';
import extractRouter from './routes/extract.js';
import downloadRouter from './routes/download.js';
import proxyRouter from './routes/proxy.js';

const app = express();
const PORT = parseInt(process.env.PORT || '3031', 10);

// ===== Middleware =====

// CORS - Allow the Next.js frontend and Vercel deployments
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    // In production, be more restrictive
    if (process.env.NODE_ENV === 'production') {
      const allowedPatterns = [
        'vercel.app',
        'localhost',
        process.env.FRONTEND_URL,
      ].filter(Boolean);

      const isAllowed = allowedPatterns.some(pattern => {
        if (!pattern) return false;
        try {
          return origin.includes(pattern);
        } catch {
          return false;
        }
      });

      if (isAllowed) {
        callback(null, true);
      } else {
        // Still allow but log warning
        console.warn(`CORS: Allowing origin: ${origin}`);
        callback(null, true);
      }
    } else {
      // In development, allow all origins
      callback(null, true);
    }
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400,
}));

// Parse JSON bodies
app.use(express.json({ limit: '1mb' }));

// Request logging
app.use((req, _res, next) => {
  const start = Date.now();
  _res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} → ${_res.statusCode} (${duration}ms)`);
  });
  next();
});

// ===== Routes =====

app.use('/api/health', healthRouter);
app.use('/api/extract', extractRouter);
app.use('/api/download-url', downloadRouter);
app.use('/api/proxy-download', proxyRouter);

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    service: 'hammel-backend',
    description: 'Hammel w Engez - Video Extraction & Download API (1800+ platforms)',
    version: '1.0.0',
    endpoints: {
      'POST /api/extract': 'Analyze a URL and extract video information (any platform)',
      'POST /api/download-url': 'Get the direct download URL for a video',
      'GET /api/proxy-download': 'Proxy download a file (stream to browser)',
      'GET /api/health': 'Health check and service capabilities',
    },
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// ===== Start Server =====

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[hammel-backend] Server running on port ${PORT}`);
  console.log(`[hammel-backend] Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`[hammel-backend] Frontend URL: ${process.env.FRONTEND_URL || 'not set'}`);
});

export default app;
