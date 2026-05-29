/**
 * Platform Detection Utilities
 *
 * Strategy: yt-dlp supports 1800+ platforms. Instead of limiting
 * to a hardcoded domain list, we let yt-dlp try ANY URL.
 * We only special-case YouTube (handled by youtubei.js for speed).
 */

export interface PlatformInfo {
  key: string;
  nameAr: string;
  nameEn: string;
}

const PLATFORM_MAP: Record<string, PlatformInfo> = {
  youtube: { key: 'youtube', nameAr: 'يوتيوب', nameEn: 'YouTube' },
  tiktok: { key: 'tiktok', nameAr: 'تيك توك', nameEn: 'TikTok' },
  facebook: { key: 'facebook', nameAr: 'فيسبوك', nameEn: 'Facebook' },
  instagram: { key: 'instagram', nameAr: 'انستجرام', nameEn: 'Instagram' },
  twitter: { key: 'twitter', nameAr: 'تويتر', nameEn: 'Twitter' },
  x: { key: 'x', nameAr: 'تويتر (X)', nameEn: 'X (Twitter)' },
  snapchat: { key: 'snapchat', nameAr: 'سناب شات', nameEn: 'Snapchat' },
  vimeo: { key: 'vimeo', nameAr: 'فيميو', nameEn: 'Vimeo' },
  dailymotion: { key: 'dailymotion', nameAr: 'ديلي موشن', nameEn: 'Dailymotion' },
  reddit: { key: 'reddit', nameAr: 'ريديت', nameEn: 'Reddit' },
  twitch: { key: 'twitch', nameAr: 'تويتش', nameEn: 'Twitch' },
  soundcloud: { key: 'soundcloud', nameAr: 'ساوند كلاود', nameEn: 'SoundCloud' },
  bilibili: { key: 'bilibili', nameAr: 'بيليبيلي', nameEn: 'Bilibili' },
  likee: { key: 'likee', nameAr: 'لايكي', nameEn: 'Likee' },
  kwai: { key: 'kwai', nameAr: 'كواي', nameEn: 'Kwai' },
  pinterest: { key: 'pinterest', nameAr: 'بنترست', nameEn: 'Pinterest' },
  rumble: { key: 'rumble', nameAr: 'رامبل', nameEn: 'Rumble' },
  odysee: { key: 'odysee', nameAr: 'أوديسي', nameEn: 'Odysee' },
  kick: { key: 'kick', nameAr: 'كيك', nameEn: 'Kick' },
  streamable: { key: 'streamable', nameAr: 'ستريمابل', nameEn: 'Streamable' },
  tumblr: { key: 'tumblr', nameAr: 'تمبلر', nameEn: 'Tumblr' },
  ninegag: { key: '9gag', nameAr: '9GAG', nameEn: '9GAG' },
  bitchute: { key: 'bitchute', nameAr: 'بيت تشيوت', nameEn: 'BitChute' },
  patreon: { key: 'patreon', nameAr: 'باتريون', nameEn: 'Patreon' },
  twitch_clips: { key: 'twitch_clips', nameAr: 'تويتش كليبس', nameEn: 'Twitch Clips' },
  weibo: { key: 'weibo', nameAr: 'ويبو', nameEn: 'Weibo' },
  youku: { key: 'youku', nameAr: 'يوكو', nameEn: 'Youku' },
  niconico: { key: 'niconico', nameAr: 'نيكو نيكو', nameEn: 'Niconico' },
};

export function detectPlatform(url: string): PlatformInfo {
  try {
    const hostname = new URL(url).hostname.toLowerCase();

    if (hostname.includes('youtube.com') || hostname.includes('youtu.be'))
      return PLATFORM_MAP.youtube;
    if (hostname.includes('tiktok.com') || hostname.includes('vm.tiktok.com'))
      return PLATFORM_MAP.tiktok;
    if (hostname.includes('facebook.com') || hostname.includes('fb.watch') || hostname.includes('fb.com'))
      return PLATFORM_MAP.facebook;
    if (hostname.includes('instagram.com'))
      return PLATFORM_MAP.instagram;
    if (hostname.includes('twitter.com') || hostname.includes('t.co'))
      return PLATFORM_MAP.twitter;
    if (hostname.includes('x.com'))
      return PLATFORM_MAP.x;
    if (hostname.includes('snapchat.com'))
      return PLATFORM_MAP.snapchat;
    if (hostname.includes('vimeo.com'))
      return PLATFORM_MAP.vimeo;
    if (hostname.includes('dailymotion.com'))
      return PLATFORM_MAP.dailymotion;
    if (hostname.includes('reddit.com'))
      return PLATFORM_MAP.reddit;
    if (hostname.includes('twitch.tv'))
      return PLATFORM_MAP.twitch;
    if (hostname.includes('soundcloud.com'))
      return PLATFORM_MAP.soundcloud;
    if (hostname.includes('bilibili.com'))
      return PLATFORM_MAP.bilibili;
    if (hostname.includes('likee.video') || hostname.includes('likee.com'))
      return PLATFORM_MAP.likee;
    if (hostname.includes('kwai.com') || hostname.includes('kwai.video'))
      return PLATFORM_MAP.kwai;
    if (hostname.includes('pinterest.com'))
      return PLATFORM_MAP.pinterest;
    if (hostname.includes('rumble.com'))
      return PLATFORM_MAP.rumble;
    if (hostname.includes('odysee.com'))
      return PLATFORM_MAP.odysee;
    if (hostname.includes('kick.com'))
      return PLATFORM_MAP.kick;
    if (hostname.includes('streamable.com'))
      return PLATFORM_MAP.streamable;
    if (hostname.includes('tumblr.com'))
      return PLATFORM_MAP.tumblr;
    if (hostname.includes('9gag.com'))
      return PLATFORM_MAP.ninegag;
    if (hostname.includes('bitchute.com'))
      return PLATFORM_MAP.bitchute;
    if (hostname.includes('patreon.com'))
      return PLATFORM_MAP.patreon;
    if (hostname.includes('weibo.com') || hostname.includes('weibo.cn'))
      return PLATFORM_MAP.weibo;
    if (hostname.includes('youku.com'))
      return PLATFORM_MAP.youku;
    if (hostname.includes('nicovideo.jp') || hostname.includes('niconico'))
      return PLATFORM_MAP.niconico;

    // Unknown platform - but yt-dlp can still try!
    return { key: 'unknown', nameAr: 'منصة أخرى', nameEn: 'Other Platform' };
  } catch {
    return { key: 'unknown', nameAr: 'منصة أخرى', nameEn: 'Other Platform' };
  }
}

export function isYouTubeUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.includes('youtube.com') || hostname.includes('youtu.be');
  } catch {
    return false;
  }
}

/**
 * Check if URL looks like a direct file link (has a file extension)
 * Direct links can be downloaded without yt-dlp
 */
export function isDirectFileUrl(url: string): boolean {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const mediaExtensions = [
      '.mp4', '.webm', '.mov', '.avi', '.mkv', '.flv', '.wmv', '.m4v',
      '.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.wma',
      '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.svg',
      '.pdf', '.docx', '.doc', '.txt', '.xlsx', '.pptx', '.csv',
      '.zip', '.rar', '.7z', '.tar', '.gz',
    ];
    return mediaExtensions.some(ext => pathname.endsWith(ext));
  } catch {
    return false;
  }
}
