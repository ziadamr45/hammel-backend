/**
 * yt-dlp Service
 * Handles video extraction using yt-dlp binary
 * yt-dlp supports 1800+ platforms - we let it try ANY URL
 */

import { spawn } from 'child_process';

export interface VideoFormat {
  formatId: string;
  ext: string;
  height: number | null;
  width: number | null;
  fps: number | null;
  filesize: number | null;
  filesizeApprox: number | null;
  vcodec: string;
  acodec: string;
  vbr: number | null;
  abr: number | null;
  url: string;
  hasVideo: boolean;
  hasAudio: boolean;
}

export interface ExtractionResult {
  success: boolean;
  platform: string;
  platformKey: string;
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  uploader: string;
  channel: string;
  viewCount: number;
  likeCount: number;
  categories: string[];
  isLive: boolean;
  formats: {
    best: VideoFormat | null;
    bestAudio: VideoFormat | null;
    bestVideo: VideoFormat | null;
    allFormats: VideoFormat[];
  };
  error?: string;
}

export interface DownloadUrlResult {
  success: boolean;
  downloadUrl: string;
  filename: string;
  ext: string;
  error?: string;
}

// Check if yt-dlp is available
let ytDlpAvailable: boolean | null = null;

export async function isYtDlpAvailable(): Promise<boolean> {
  if (ytDlpAvailable !== null) return ytDlpAvailable;

  return new Promise((resolve) => {
    const proc = spawn('yt-dlp', ['--version'], { timeout: 5000 });
    proc.on('close', (code) => {
      ytDlpAvailable = code === 0;
      resolve(ytDlpAvailable);
    });
    proc.on('error', () => {
      ytDlpAvailable = false;
      resolve(false);
    });
  });
}

// Reset availability cache (for testing)
export function resetYtDlpAvailability(): void {
  ytDlpAvailable = null;
}

// Extract video info using yt-dlp - works for 1800+ platforms
export function extractWithYtDlp(url: string): Promise<ExtractionResult> {
  return new Promise((resolve) => {
    const args = [
      '--skip-download',
      '--dump-json',
      '--no-warnings',
      '--no-check-certificates',
      '--user-agent',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      '--referer', url,
      url,
    ];

    const proc = spawn('yt-dlp', args, { timeout: 120000 });
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => { stdout += data.toString(); });
    proc.stderr.on('data', (data: Buffer) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code !== 0 || !stdout.trim()) {
        resolve({
          success: false, platform: 'unknown', platformKey: 'unknown',
          title: '', description: '', duration: 0, thumbnail: '',
          uploader: '', channel: '', viewCount: 0, likeCount: 0,
          categories: [], isLive: false,
          formats: { best: null, bestAudio: null, bestVideo: null, allFormats: [] },
          error: stderr || `yt-dlp exited with code ${code}`,
        });
        return;
      }

      try {
        const info = JSON.parse(stdout);
        const allFormats: VideoFormat[] = (info.formats || [])
          .filter((f: any) => f.url || f.formatId)
          .map((f: any) => ({
            formatId: f.format_id || f.formatId || '',
            ext: f.ext || 'mp4',
            height: f.height || null,
            width: f.width || null,
            fps: f.fps || null,
            filesize: f.filesize || null,
            filesizeApprox: f.filesize_approx || f.filesizeApprox || null,
            vcodec: f.vcodec || 'none',
            acodec: f.acodec || 'none',
            vbr: f.vbr || null,
            abr: f.abr || null,
            url: f.url || '',
            hasVideo: !!(f.vcodec && f.vcodec !== 'none'),
            hasAudio: !!(f.acodec && f.acodec !== 'none'),
          }));

        const combinedFormats = allFormats.filter(f => f.hasVideo && f.hasAudio && f.url);
        const best = combinedFormats.length > 0
          ? combinedFormats.reduce((a, b) => (b.height || 0) > (a.height || 0) ? b : a)
          : null;

        const videoOnlyFormats = allFormats.filter(f => f.hasVideo && !f.hasAudio && f.url);
        const bestVideo = videoOnlyFormats.length > 0
          ? videoOnlyFormats.reduce((a, b) => (b.height || 0) > (a.height || 0) ? b : a)
          : null;

        const audioOnlyFormats = allFormats.filter(f => !f.hasVideo && f.hasAudio && f.url);
        const bestAudio = audioOnlyFormats.length > 0
          ? audioOnlyFormats.reduce((a, b) => (b.abr || 0) > (a.abr || 0) ? b : a)
          : null;

        const platformMap: Record<string, string> = {
          youtube: 'يوتيوب', tiktok: 'تيك توك', facebook: 'فيسبوك',
          instagram: 'انستجرام', twitter: 'تويتر', x: 'تويتر (X)',
          snapchat: 'سناب شات', vimeo: 'فيميو', dailymotion: 'ديلي موشن',
          reddit: 'ريديت', twitch: 'تويتش', soundcloud: 'ساوند كلاود',
          bilibili: 'بيليبيلي', likee: 'لايكي', kwai: 'كواي',
          pinterest: 'بنترست', rumble: 'رامبل', odysee: 'أوديسي',
          kick: 'كيك', streamable: 'ستريمابل', tumblr: 'تمبلر',
          patreon: 'باتريون', weibo: 'ويبو', youku: 'يوكو',
          niconico: 'نيكو نيكو',
        };

        const extractorKey = info.extractor_key?.toLowerCase() || '';
        const extractor = info.extractor?.toLowerCase() || '';
        const platformName = platformMap[extractorKey] || platformMap[extractorKey.split(':')[0]] || platformMap[extractor] || extractorKey || 'منصة أخرى';

        resolve({
          success: true,
          platform: platformName,
          platformKey: extractorKey,
          title: info.title || '',
          description: (info.description || '').substring(0, 500),
          duration: info.duration || 0,
          thumbnail: info.thumbnail || '',
          uploader: info.uploader || '',
          channel: info.channel || info.uploader || '',
          viewCount: info.view_count || info.viewCount || 0,
          likeCount: info.like_count || info.likeCount || 0,
          categories: info.categories || [],
          isLive: info.is_live || false,
          formats: { best, bestAudio, bestVideo, allFormats },
        });
      } catch (err) {
        resolve({
          success: false, platform: 'unknown', platformKey: 'unknown',
          title: '', description: '', duration: 0, thumbnail: '',
          uploader: '', channel: '', viewCount: 0, likeCount: 0,
          categories: [], isLive: false,
          formats: { best: null, bestAudio: null, bestVideo: null, allFormats: [] },
          error: `Failed to parse yt-dlp output: ${err}`,
        });
      }
    });

    proc.on('error', (err) => {
      resolve({
        success: false, platform: 'unknown', platformKey: 'unknown',
        title: '', description: '', duration: 0, thumbnail: '',
        uploader: '', channel: '', viewCount: 0, likeCount: 0,
        categories: [], isLive: false,
        formats: { best: null, bestAudio: null, bestVideo: null, allFormats: [] },
        error: `Failed to spawn yt-dlp: ${err.message}`,
      });
    });
  });
}

// Get download URL using yt-dlp
export function getDownloadUrl(url: string, formatId?: string): Promise<DownloadUrlResult> {
  return new Promise((resolve) => {
    const args = [
      '--skip-download', '--get-url', '--no-warnings',
      '--no-check-certificates',
      '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    ];

    if (formatId) {
      args.push('-f', formatId);
    } else {
      args.push('-f', 'best[ext=mp4]/best');
    }
    args.push(url);

    const proc = spawn('yt-dlp', args, { timeout: 60000 });
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => { stdout += data.toString(); });
    proc.stderr.on('data', (data: Buffer) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code !== 0 || !stdout.trim()) {
        resolve({ success: false, downloadUrl: '', filename: '', ext: 'mp4', error: stderr || `exited with code ${code}` });
        return;
      }
      const urls = stdout.trim().split('\n').filter(Boolean);
      resolve({ success: true, downloadUrl: urls[0], filename: '', ext: 'mp4' });
    });

    proc.on('error', (err) => {
      resolve({ success: false, downloadUrl: '', filename: '', ext: 'mp4', error: err.message });
    });
  });
}

// Get filename using yt-dlp
export function getFilename(url: string, formatId?: string): Promise<string> {
  return new Promise((resolve) => {
    const args = ['--skip-download', '--get-filename', '--no-warnings', '--no-check-certificates'];
    if (formatId) {
      args.push('-f', formatId);
    } else {
      args.push('-f', 'best[ext=mp4]/best');
    }
    args.push('-o', '%(title)s.%(ext)s', url);

    const proc = spawn('yt-dlp', args, { timeout: 30000 });
    let stdout = '';
    proc.stdout.on('data', (data: Buffer) => { stdout += data.toString(); });
    proc.on('close', () => resolve(stdout.trim() || 'video.mp4'));
    proc.on('error', () => resolve('video.mp4'));
  });
}
