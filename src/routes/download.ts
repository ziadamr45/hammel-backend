/**
 * Download Route - Get download URL for a specific format
 * Supports YouTube via youtubei.js, ALL other platforms via yt-dlp
 */

import { Router, Request, Response } from 'express';
import { getYouTubeDownloadUrl } from '../services/youtube.js';
import { getDownloadUrl, getFilename, isYtDlpAvailable } from '../services/yt-dlp.js';
import { isYouTubeUrl } from '../utils/platform.js';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { url, formatId } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'URL is required',
      });
    }

    // YouTube → youtubei.js
    if (isYouTubeUrl(url)) {
      const result = await getYouTubeDownloadUrl(url, formatId);
      if (result.error || !result.url) {
        return res.status(422).json({
          success: false,
          error: result.error || 'Could not extract download URL',
        });
      }
      return res.json({
        success: true,
        downloadUrl: result.url,
        filename: result.filename,
        ext: result.ext,
        extractor: 'youtubei.js',
      });
    }

    // ALL other platforms → yt-dlp (supports 1800+ platforms)
    const ytDlpOk = await isYtDlpAvailable();
    if (!ytDlpOk) {
      return res.status(501).json({
        success: false,
        error: 'خدمة التحميل غير متاحة حاليًا',
        errorEn: 'Download service is currently unavailable',
      });
    }

    const [dlResult, filename] = await Promise.all([
      getDownloadUrl(url, formatId),
      getFilename(url, formatId),
    ]);

    if (dlResult.error || !dlResult.downloadUrl) {
      return res.status(422).json({
        success: false,
        error: dlResult.error || 'Could not extract download URL from this platform',
        errorEn: 'Could not extract download URL. This platform may not be supported.',
      });
    }

    return res.json({
      success: true,
      downloadUrl: dlResult.downloadUrl,
      filename: filename || 'video.mp4',
      ext: dlResult.ext,
      extractor: 'yt-dlp',
    });
  } catch (error) {
    console.error('Download URL error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get download URL',
    });
  }
});

export default router;
