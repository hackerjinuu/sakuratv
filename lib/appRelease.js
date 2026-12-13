// The Android app's download, published as GitHub Releases on the app's repository.
// "latest/download/SakuraTV.apk" always points at the newest release's APK, so the
// website never needs a change when a new version ships.
export const APP_REPO = 'hackerjinuu/sakuratv-app';
export const APP_REPO_URL = `https://github.com/${APP_REPO}`;
export const APK_URL = `${APP_REPO_URL}/releases/latest/download/SakuraTV.apk`;
export const RELEASES_URL = `${APP_REPO_URL}/releases`;

// Shown if GitHub can't be reached.
const FALLBACK = { version: '1.0.0', sizeMb: 3.5, publishedAt: null, url: APK_URL };

/** The newest release's version, APK size and date. Cached for an hour. */
export async function getLatestAppRelease() {
  try {
    const res = await fetch(`https://api.github.com/repos/${APP_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return FALLBACK;
    const data = await res.json();
    const apk = (data.assets || []).find(a => a.name === 'SakuraTV.apk')
      || (data.assets || []).find(a => a.name?.endsWith('.apk'));
    return {
      version: String(data.tag_name || FALLBACK.version).replace(/^v/, ''),
      sizeMb: apk ? Math.round((apk.size / 1048576) * 10) / 10 : FALLBACK.sizeMb,
      publishedAt: data.published_at || null,
      url: APK_URL,
    };
  } catch {
    return FALLBACK;
  }
}
