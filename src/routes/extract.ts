/**
 * Extract Route - Analyze a URL and return video/file information
 *
 * Strategy:
 * 1. YouTube URLs → youtubei.js (fast, no binary dependency)
 * 2. ALL other URLs → yt-dlp (supports 1800+ platforms)
 * 3. Direct file URLs → basic HEAD request info
 *
 * yt-dlp can handle virtually any video platform in the world.
 */

import { Router, Request, Response } from 'express';
import { extractYouTubeInfo } from '../services/youtube.js';
import { extractWithYtDlp, isYtDlpAvailable } from '../services/yt-dlp.js';
import { detectPlatform, isYouTubeUrl, isDirectFileUrl } from '../utils/platform.js';

const router = Router();

// Unified format interface for the API response
interface FormatOption {
  formatId: string;
  quality: string;
  label: string;
  ext: string;
  hasVideo: boolean;
  hasAudio: boolean;
  height: number | null;
  fileSize: string | null;
  fileSizeBytes: number | null;
}

function formatFileSize(bytes: number | null): string | null {
  if (!bytes) return null;
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
}

router.post('/', async (req: Request, res: Response) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'يرجى إدخال رابط صالح',
        errorEn: 'Please enter a valid URL',
      });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        error: 'الرابط غير صالح',
        errorEn: 'Invalid URL format',
      });
    }

    const platformInfo = detectPlatform(url);

    // ===== Route 1: YouTube → youtubei.js =====
    if (isYouTubeUrl(url)) {
      const result = await extractYouTubeInfo(url);

      if (!result.success) {
        return res.status(422).json({
          success: false,
          error: result.error || 'لم نتمكن من تحليل هذا الرابط.',
          platform: platformInfo,
        });
      }

      const qualityOptions = buildQualityOptions(result.formats.allFormats);

      return res.json({
        success: true,
        url,
        filename: result.title || 'video',
        extension: result.formats.best?.ext || 'mp4',
        category: 'video',
        mimeType: 'video/mp4',
        fileSize: formatFileSize(result.formats.best?.fileSizeApprox || null),
        fileSizeBytes: result.formats.best?.fileSizeApprox || null,
        isDirectLink: false,
        canPreview: true,
        source: platformInfo.nameAr,
        thumbnailUrl: result.thumbnail || null,
        extractorTitle: result.title,
        extractorThumbnail: result.thumbnail,
        extractorPlatform: platformInfo,
        extractorDuration: result.duration,
        extractorUploader: result.uploader,
        extractorViewCount: result.viewCount,
        extractorLikeCount: result.likeCount,
        extractorDescription: result.description,
        qualityOptions,
        needsExtractorDownload: true,
        originalUrl: url,
        extractor: 'youtubei.js',
      });
    }

    // ===== Route 2: Direct file URLs → try yt-dlp first, fallback to HEAD =====
    // Even direct-looking URLs might be embed pages, so we try yt-dlp first

    // ===== Route 3: ALL other URLs → yt-dlp =====
    // yt-dlp supports 1800+ platforms - let it try any URL
    const ytDlpOk = await isYtDlpAvailable();

    if (ytDlpOk) {
      const result = await extractWithYtDlp(url);

      if (result.success) {
        const qualityOptions = buildQualityOptionsFromYtDlp(result.formats.allFormats);

        return res.json({
          success: true,
          url,
          filename: result.title || 'video',
          extension: result.formats.best?.ext || 'mp4',
          category: 'video',
          mimeType: 'video/mp4',
          fileSize: formatFileSize(result.formats.best?.filesizeApprox || result.formats.best?.filesize || null),
          fileSizeBytes: result.formats.best?.filesizeApprox || result.formats.best?.filesize || null,
          isDirectLink: false,
          canPreview: true,
          source: platformInfo.nameAr !== 'منصة أخرى' ? platformInfo.nameAr : result.platform,
          thumbnailUrl: result.thumbnail || null,
          extractorTitle: result.title,
          extractorThumbnail: result.thumbnail,
          extractorPlatform: platformInfo.key !== 'unknown' ? platformInfo : { key: result.platformKey, nameAr: result.platform, nameEn: result.platform },
          extractorDuration: result.duration,
          extractorUploader: result.uploader,
          extractorViewCount: result.viewCount,
          extractorLikeCount: result.likeCount,
          extractorDescription: result.description,
          qualityOptions,
          needsExtractorDownload: true,
          originalUrl: url,
          extractor: 'yt-dlp',
        });
      }

      // If yt-dlp failed but it looks like a direct file URL, return basic info
      if (isDirectFileUrl(url)) {
        return res.json({
          success: true,
          url,
          filename: extractFilenameFromUrl(url),
          extension: extractExtensionFromUrl(url),
          category: 'unknown',
          mimeType: null,
          fileSize: null,
          fileSizeBytes: null,
          isDirectLink: true,
          canPreview: false,
          source: null,
          thumbnailUrl: null,
          qualityOptions: [],
          needsExtractorDownload: false,
          originalUrl: url,
          extractor: null,
        });
      }

      // yt-dlp failed for non-file URL
      return res.status(422).json({
        success: false,
        error: result.error
          ? `لم نتمكن من تحليل هذا الرابط: ${result.error.substring(0, 100)}`
          : 'لم نتمكن من تحليل هذا الرابط. تأكد أنه رابط صحيح لفيديو أو ملف.',
        errorEn: 'Could not analyze this URL. Make sure it is a valid video or file link.',
        platform: platformInfo,
      });
    }

    // yt-dlp not available - limited functionality
    if (isDirectFileUrl(url)) {
      return res.json({
        success: true,
        url,
        filename: extractFilenameFromUrl(url),
        extension: extractExtensionFromUrl(url),
        category: 'unknown',
        mimeType: null,
        fileSize: null,
        fileSizeBytes: null,
        isDirectLink: true,
        canPreview: false,
        source: null,
        thumbnailUrl: null,
        qualityOptions: [],
        needsExtractorDownload: false,
        originalUrl: url,
        extractor: null,
      });
    }

    return res.status(501).json({
      success: false,
      error: 'خدمة استخراج الفيديو غير متاحة حاليًا.',
      errorEn: 'Video extraction service is currently unavailable.',
      platform: platformInfo,
    });

  } catch (error) {
    console.error('Extract error:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تحليل الرابط',
      errorEn: 'An error occurred while analyzing the URL',
    });
  }
});

// Helper functions
function buildQualityOptions(formats: any[]): FormatOption[] {
  const options: FormatOption[] = [];
  const seenHeights = new Set<number>();

  // Combined (video+audio)
  const combined = formats
    .filter(f => f.hasVideo && f.hasAudio && f.url)
    .sort((a, b) => (b.height || 0) - (a.height || 0));

  for (const fmt of combined) {
    if (fmt.height && !seenHeights.has(fmt.height)) {
      seenHeights.add(fmt.height);
      options.push({
        formatId: fmt.formatId,
        quality: `${fmt.height}p`,
        label: `${fmt.height}p (فيديو+صوت)`,
        ext: fmt.ext || 'mp4',
        hasVideo: true,
        hasAudio: true,
        height: fmt.height,
        fileSize: formatFileSize(fmt.fileSizeApprox || fmt.fileSize || null),
        fileSizeBytes: fmt.fileSizeApprox || fmt.fileSize || null,
      });
    }
  }

  // Video only
  const videoOnly = formats
    .filter(f => f.hasVideo && !f.hasAudio && f.url)
    .sort((a, b) => (b.height || 0) - (a.height || 0));

  for (const fmt of videoOnly) {
    if (fmt.height && !seenHeights.has(fmt.height)) {
      seenHeights.add(fmt.height);
      options.push({
        formatId: fmt.formatId,
        quality: `${fmt.height}p`,
        label: `${fmt.height}p (فيديو فقط)`,
        ext: fmt.ext || 'mp4',
        hasVideo: true,
        hasAudio: false,
        height: fmt.height,
        fileSize: formatFileSize(fmt.fileSizeApprox || fmt.fileSize || null),
        fileSizeBytes: fmt.fileSizeApprox || fmt.fileSize || null,
      });
    }
  }

  // Audio only
  const audioOnly = formats
    .filter(f => !f.hasVideo && f.hasAudio && f.url)
    .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));

  for (const fmt of audioOnly.slice(0, 3)) {
    options.push({
      formatId: fmt.formatId,
      quality: fmt.quality || `${Math.round((fmt.bitrate || 0) / 1000)}kbps`,
      label: `${fmt.quality || `${Math.round((fmt.bitrate || 0) / 1000)}kbps`} (صوت فقط)`,
      ext: fmt.ext || 'mp3',
      hasVideo: false,
      hasAudio: true,
      height: null,
      fileSize: formatFileSize(fmt.fileSizeApprox || fmt.fileSize || null),
      fileSizeBytes: fmt.fileSizeApprox || fmt.fileSize || null,
    });
  }

  return options.slice(0, 15);
}

function buildQualityOptionsFromYtDlp(formats: any[]): FormatOption[] {
  const options: FormatOption[] = [];
  const seenHeights = new Set<number>();

  const combined = formats
    .filter((f: any) => f.hasVideo && f.hasAudio && f.url)
    .sort((a: any, b: any) => (b.height || 0) - (a.height || 0));

  for (const fmt of combined) {
    if (fmt.height && !seenHeights.has(fmt.height)) {
      seenHeights.add(fmt.height);
      options.push({
        formatId: fmt.formatId,
        quality: `${fmt.height}p`,
        label: `${fmt.height}p (فيديو+صوت)`,
        ext: fmt.ext || 'mp4',
        hasVideo: true,
        hasAudio: true,
        height: fmt.height,
        fileSize: formatFileSize(fmt.filesizeApprox || fmt.filesize || null),
        fileSizeBytes: fmt.filesizeApprox || fmt.filesize || null,
      });
    }
  }

  const videoOnly = formats
    .filter((f: any) => f.hasVideo && !f.hasAudio && f.url)
    .sort((a: any, b: any) => (b.height || 0) - (a.height || 0));

  for (const fmt of videoOnly) {
    if (fmt.height && !seenHeights.has(fmt.height)) {
      seenHeights.add(fmt.height);
      options.push({
        formatId: fmt.formatId,
        quality: `${fmt.height}p`,
        label: `${fmt.height}p (فيديو فقط)`,
        ext: fmt.ext || 'mp4',
        hasVideo: true,
        hasAudio: false,
        height: fmt.height,
        fileSize: formatFileSize(fmt.filesizeApprox || fmt.filesize || null),
        fileSizeBytes: fmt.filesizeApprox || fmt.filesize || null,
      });
    }
  }

  const audioOnly = formats
    .filter((f: any) => !f.hasVideo && f.hasAudio && f.url)
    .sort((a: any, b: any) => (b.abr || 0) - (a.abr || 0));

  for (const fmt of audioOnly.slice(0, 3)) {
    options.push({
      formatId: fmt.formatId,
      quality: `${Math.round(fmt.abr || 0)}kbps`,
      label: `${Math.round(fmt.abr || 0)}kbps (صوت فقط)`,
      ext: fmt.ext || 'mp3',
      hasVideo: false,
      hasAudio: true,
      height: null,
      fileSize: formatFileSize(fmt.filesizeApprox || fmt.filesize || null),
      fileSizeBytes: fmt.filesizeApprox || fmt.filesize || null,
    });
  }

  return options.slice(0, 15);
}

function extractFilenameFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const segments = urlObj.pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1] || '';
    const filename = lastSegment.split('?')[0];
    if (filename && filename.includes('.')) return decodeURIComponent(filename);
    return `${urlObj.hostname.replace('www.', '')}-${Date.now()}`;
  } catch {
    return `file-${Date.now()}`;
  }
}

function extractExtensionFromUrl(url: string): string {
  const filename = extractFilenameFromUrl(url);
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export default router;
