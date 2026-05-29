/**
 * Hammel w Engez - Backend API Server
 *
 * This server handles:
 * - Video extraction (YouTube via youtubei.js, others via yt-dlp)
 * - Download URL generation
 * - Proxy file streaming to avoid CORS issues
 *
 * Deploy on Railway or Render
 */

import express from 'express';
import cors from 'cors';

import healthRouter from './routes/health';
import extractRouter from './routes/extract';
import downloadRouter from './routes/download';
import proxyRouter from './routes/proxy';

const app = express();
const PORT = parseInt(process.env.PORT || '3031', 10);

// ===== Middleware =====

// CORS - Allow your Next.js frontend
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'https://hammel-w-engez.vercel.app',
  // Add your Vercel deployment URL here
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.some(allowed => {
      if (allowed === '*') return true;
      try {
        const allowedUrl = new URL(allowed);
        const originUrl = new URL(origin);
        return originUrl.hostname === allowedUrl.hostname ||
               originUrl.hostname.endsWith(`.${allowedUrl.hostname}`);
      } catch {
        return allowed === origin;
      }
    })) {
      callback(null, true);
    } else {
      // In development, allow all origins
      if (process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400, // 24 hours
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
    description: 'Hammel w Engez - Video Extraction & Download API',
    version: '1.0.0',
    endpoints: {
      'POST /api/extract': 'Analyze a URL and extract video information',
      'POST /api/download-url': 'Get the direct download URL for a video',
      'GET /api/proxy-download': 'Proxy download a file (stream to browser)',
      'GET /api/health': 'Health check and service capabilities',
    },
    docs: 'https://github.com/ziadamr45/Hammel-w-Engez',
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
  console.log(`
╔══════════════════════════════════════════╗
║   حمّل وانجز - Backend API Server        ║
║   Hammel w Engez - Backend API           ║
╠══════════════════════════════════════════╣
║   Port: ${PORT}                            ║
║   Environment: ${process.env.NODE_ENV || 'development'}              ║
║   Frontend: ${process.env.FRONTEND_URL || 'http://localhost:3000'}   ║
╚══════════════════════════════════════════╝
  `);
});

export default app;
