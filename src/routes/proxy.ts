/**
 * Proxy Download Route - Stream file from CDN to browser
 * This avoids CORS issues when downloading from social media CDNs
 */

import { Router, Request, Response } from 'express';
import { getYouTubeDownloadUrl } from '../services/youtube';
import { getDownloadUrl, isYtDlpAvailable } from '../services/yt-dlp';
import { isYouTubeUrl, isSocialMediaUrl } from '../utils/platform';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const url = req.query.url as string;
    const formatId = req.query.formatId as string;
    const filename = (req.query.filename as string) || 'video.mp4';

    if (!url) {
      return res.status(400).json({ success: false, error: 'URL is required' });
    }

    // Step 1: Get the actual download URL
    let downloadUrl = '';
    let ext = 'mp4';

    if (isYouTubeUrl(url)) {
      const result = await getYouTubeDownloadUrl(url, formatId || undefined);
      if (result.error || !result.url) {
        return res.status(422).json({ success: false, error: result.error || 'Could not extract URL' });
      }
      downloadUrl = result.url;
      ext = result.ext;
    } else if (isSocialMediaUrl(url)) {
      const ytDlpOk = await isYtDlpAvailable();
      if (!ytDlpOk) {
        return res.status(501).json({ success: false, error: 'Extraction service unavailable' });
      }

      const result = await getDownloadUrl(url, formatId || undefined);
      if (result.error || !result.downloadUrl) {
        return res.status(422).json({ success: false, error: result.error || 'Could not extract URL' });
      }
      downloadUrl = result.downloadUrl;
      ext = result.ext;
    } else {
      return res.status(400).json({ success: false, error: 'Unsupported URL type' });
    }

    // Step 2: Stream the file from CDN to browser
    const fileRes = await fetch(downloadUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
        'Referer': new URL(url).origin + '/',
      },
      redirect: 'follow',
      // @ts-ignore - signal timeout
      signal: AbortSignal.timeout(300000), // 5 min timeout
    });

    if (!fileRes.ok) {
      return res.status(502).json({
        success: false,
        error: `Failed to download file: ${fileRes.status}`,
      });
    }

    // Stream the response
    const contentType = fileRes.headers.get('content-type') || 'application/octet-stream';
    const contentLength = fileRes.headers.get('content-length');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }
    res.setHeader('Cache-Control', 'no-cache');
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (!fileRes.body) {
      return res.status(502).json({ success: false, error: 'No response body from CDN' });
    }

    // Stream the body to the response
    // @ts-ignore - ReadableStream to Node stream
    const reader = fileRes.body.getReader();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    } catch (streamErr) {
      console.error('Stream error:', streamErr);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: 'Stream failed' });
      } else {
        res.end();
      }
    }
  } catch (error) {
    console.error('Proxy download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Failed to download file' });
    }
  }
});

export default router;
