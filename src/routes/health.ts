/**
 * Health Check Route
 */

import { Router, Request, Response } from 'express';
import { isYtDlpAvailable } from '../services/yt-dlp.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const ytDlpOk = await isYtDlpAvailable();

  res.json({
    status: 'ok',
    service: 'hammel-backend',
    version: '1.0.0',
    capabilities: {
      youtube: true,           // Always available via youtubei.js
      ytDlp: ytDlpOk,         // Required for ALL other platforms
      '1800+ platforms': ytDlpOk,
    },
    ytDlpAvailable: ytDlpOk,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

export default router;
