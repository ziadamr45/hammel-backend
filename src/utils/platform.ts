/**
 * Platform Detection Utilities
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
};

export function detectPlatform(url: string): PlatformInfo {
  try {
    const hostname = new URL(url).hostname.toLowerCase();

    if (hostname.includes('youtube.com') || hostname.includes('youtu.be'))
      return PLATFORM_MAP.youtube;
    if (hostname.includes('tiktok.com') || hostname.includes('vm.tiktok.com'))
      return PLATFORM_MAP.tiktok;
    if (hostname.includes('facebook.com') || hostname.includes('fb.watch'))
      return PLATFORM_MAP.facebook;
    if (hostname.includes('instagram.com'))
      return PLATFORM_MAP.instagram;
    if (hostname.includes('twitter.com') || hostname.includes('x.com'))
      return PLATFORM_MAP.twitter;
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

    return { key: 'unknown', nameAr: 'منصة أخرى', nameEn: 'Other' };
  } catch {
    return { key: 'unknown', nameAr: 'منصة أخرى', nameEn: 'Other' };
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

// Known social media domains
const SOCIAL_MEDIA_DOMAINS = [
  'youtube.com', 'youtu.be', 'm.youtube.com',
  'tiktok.com', 'vm.tiktok.com',
  'facebook.com', 'fb.watch', 'fb.com',
  'instagram.com',
  'twitter.com', 'x.com', 't.co',
  'snapchat.com',
  'pinterest.com',
  'reddit.com',
  'vimeo.com',
  'dailymotion.com',
  'twitch.tv',
  'soundcloud.com',
  'bilibili.com',
  'likee.video', 'likee.com',
  'kwai.com', 'kwai.video',
  'streamable.com',
  'rumble.com',
  'odysee.com',
];

export function isSocialMediaUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return SOCIAL_MEDIA_DOMAINS.some(domain =>
      hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}
