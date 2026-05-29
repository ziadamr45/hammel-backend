/**
 * Download Route - Get download URL for a specific format
 */

import { Router, Request, Response } from 'express';
import { getYouTubeDownloadUrl } from '../services/youtube';
import { getDownloadUrl, getFilename, isYtDlpAvailable } from '../services/yt-dlp';
import { isYouTubeUrl, isSocialMediaUrl } from '../utils/platform';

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

    // Other platforms → yt-dlp
    if (isSocialMediaUrl(url)) {
      const ytDlpOk = await isYtDlpAvailable();
      if (!ytDlpOk) {
        return res.status(501).json({
          success: false,
          error: 'خدمة التحميل غير متاحة لهذه المنصة حاليًا',
        });
      }

      const [dlResult, filename] = await Promise.all([
        getDownloadUrl(url, formatId),
        getFilename(url, formatId),
      ]);

      if (dlResult.error || !dlResult.downloadUrl) {
        return res.status(422).json({
          success: false,
          error: dlResult.error || 'Could not extract download URL',
        });
      }

      return res.json({
        success: true,
        downloadUrl: dlResult.downloadUrl,
        filename: filename || 'video.mp4',
        ext: dlResult.ext,
        extractor: 'yt-dlp',
      });
    }

    return res.status(400).json({
      success: false,
      error: 'This URL type is not supported for download',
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
