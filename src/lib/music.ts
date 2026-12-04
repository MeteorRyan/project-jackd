const WEB = 'https://music.youtube.com/';

/**
 * Link that opens the YouTube Music app on Android (falling back to the website if it isn't
 * installed). Music keeps playing there with the screen locked; control it from the notification shade.
 */
export function youtubeMusicUrl(ua = navigator.userAgent): string {
  if (!/Android/i.test(ua)) return WEB;
  const fallback = encodeURIComponent(WEB);
  return `intent://music.youtube.com/#Intent;scheme=https;package=com.google.android.apps.youtube.music;S.browser_fallback_url=${fallback};end`;
}
