/**
 * YouTube Service using youtubei.js
 * Uses ESM top-level import since we're now an ESM module
 */
import { Innertube } from 'youtubei.js';

export interface YouTubeFormat {
  formatId: string;
  url: string;
  ext: string;
  height: number | null;
  width: number | null;
  bitrate: number | null;
  fileSize: number | null;
  fileSizeApprox: number | null;
  vcodec: string;
  acodec: string;
  hasVideo: boolean;
  hasAudio: boolean;
  quality: string;
  mimeType: string;
}

export interface YouTubeExtractionResult {
  success: boolean;
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  uploader: string;
  viewCount: number;
  likeCount: number;
  categories: string[];
  isLive: boolean;
  formats: {
    best: YouTubeFormat | null;
    bestAudio: YouTubeFormat | null;
    bestVideo: YouTubeFormat | null;
    allFormats: YouTubeFormat[];
  };
  error?: string;
}

// Extract video ID from various YouTube URL formats
function extractVideoId(url: string): string | null {
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname.includes('youtu.be')) {
      return urlObj.pathname.slice(1).split(/[?&]/)[0] || null;
    }
    if (urlObj.pathname.includes('/shorts/')) {
      return urlObj.pathname.split('/shorts/')[1]?.split(/[?&]/)[0] || null;
    }
    if (urlObj.pathname.includes('/live/')) {
      return urlObj.pathname.split('/live/')[1]?.split(/[?&]/)[0] || null;
    }
    return urlObj.searchParams.get('v');
  } catch {
    return null;
  }
}

// Main extraction function
export async function extractYouTubeInfo(url: string): Promise<YouTubeExtractionResult> {
  const emptyResult: YouTubeExtractionResult = {
    success: false, title: '', description: '', duration: 0, thumbnail: '',
    uploader: '', viewCount: 0, likeCount: 0, categories: [], isLive: false,
    formats: { best: null, bestAudio: null, bestVideo: null, allFormats: [] },
  };

  let yt: any;
  try {
    yt = await Innertube.create({ generate_session_locally: true });
  } catch {
    return { ...emptyResult, error: 'فشل الاتصال بيوتيوب. حاول مرة أخرى.' };
  }

  const videoId = extractVideoId(url);
  if (!videoId) {
    return { ...emptyResult, error: 'لم نتمكن من استخراج معرف الفيديو من الرابط.' };
  }

  let info: any;
  try {
    info = await yt.getInfo(videoId);
  } catch {
    return { ...emptyResult, error: 'لم نتمكن من الحصول على معلومات الفيديو. تأكد أن الرابط صحيح.' };
  }

  const basicInfo = info.basic_info || {};
  const streamingData = info.streaming_data || {};
  const allFormats: YouTubeFormat[] = [];

  // Process combined formats (video + audio)
  for (const f of (streamingData.formats || []).filter((f: any) => f.has_video && f.has_audio)) {
    try {
      const decipheredUrl = await f.decipher(yt.session.player);
      if (typeof decipheredUrl === 'string' && decipheredUrl.startsWith('http')) {
        allFormats.push({
          formatId: f.itag?.toString() || '',
          url: decipheredUrl,
          ext: f.mime_type?.split(';')[0]?.split('/')[1]?.trim() || 'mp4',
          height: f.height || null,
          width: f.width || null,
          bitrate: f.bitrate || null,
          fileSize: f.content_length || null,
          fileSizeApprox: f.content_length || null,
          vcodec: f.mime_type || '',
          acodec: f.mime_type || '',
          hasVideo: true,
          hasAudio: true,
          quality: f.quality_label || `${f.height || 0}p`,
          mimeType: f.mime_type || 'video/mp4',
        });
      }
    } catch { /* skip formats that fail to decipher */ }
  }

  // Process adaptive formats
  for (const f of (streamingData.adaptive_formats || []).filter((f: any) => f.has_video || f.has_audio)) {
    try {
      const decipheredUrl = await f.decipher(yt.session.player);
      if (typeof decipheredUrl === 'string' && decipheredUrl.startsWith('http')) {
        allFormats.push({
          formatId: f.itag?.toString() || '',
          url: decipheredUrl,
          ext: f.mime_type?.split(';')[0]?.split('/')[1]?.trim() || 'mp4',
          height: f.height || null,
          width: f.width || null,
          bitrate: f.bitrate || null,
          fileSize: f.content_length || null,
          fileSizeApprox: f.content_length || null,
          vcodec: f.has_video ? (f.mime_type || 'video') : 'none',
          acodec: f.has_audio ? (f.mime_type || 'audio') : 'none',
          hasVideo: f.has_video,
          hasAudio: f.has_audio,
          quality: f.quality_label || (f.has_audio ? `${Math.round((f.bitrate || 0) / 1000)}kbps` : `${f.height || 0}p`),
          mimeType: f.mime_type || '',
        });
      }
    } catch { /* skip */ }
  }

  // Sort and find best formats
  const videoWithAudio = allFormats.filter(f => f.hasVideo && f.hasAudio).sort((a, b) => (b.height || 0) - (a.height || 0));
  const videoOnly = allFormats.filter(f => f.hasVideo && !f.hasAudio).sort((a, b) => (b.height || 0) - (a.height || 0));
  const audioOnly = allFormats.filter(f => !f.hasVideo && f.hasAudio).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));

  return {
    success: true,
    title: basicInfo.title || '',
    description: (basicInfo.short_description || '').substring(0, 500),
    duration: basicInfo.duration || 0,
    thumbnail: basicInfo.thumbnail?.[0]?.url || basicInfo.thumbnail?.[1]?.url || '',
    uploader: basicInfo.author || '',
    viewCount: basicInfo.view_count || 0,
    likeCount: 0,
    categories: basicInfo.category ? [basicInfo.category] : [],
    isLive: basicInfo.is_live || false,
    formats: {
      best: videoWithAudio[0] || null,
      bestVideo: videoOnly[0] || null,
      bestAudio: audioOnly[0] || null,
      allFormats,
    },
  };
}

// Get download URL for a specific format
export async function getYouTubeDownloadUrl(
  url: string,
  formatId?: string
): Promise<{ url: string; filename: string; ext: string; error?: string }> {
  const info = await extractYouTubeInfo(url);
  if (!info.success) {
    return { url: '', filename: '', ext: 'mp4', error: info.error };
  }

  let format: YouTubeFormat | null = null;
  if (formatId) {
    format = info.formats.allFormats.find(f => f.formatId === formatId) || null;
  }
  if (!format) {
    format = info.formats.best || info.formats.allFormats[0] || null;
  }

  if (!format?.url) {
    return { url: '', filename: '', ext: 'mp4', error: 'لم نتمكن من الحصول على رابط التحميل.' };
  }

  const filename = info.title
    ? `${info.title.replace(/[<>:"/\\|?*]/g, '').substring(0, 200)}.${format.ext}`
    : `video.${format.ext}`;

  return { url: format.url, filename, ext: format.ext };
}
