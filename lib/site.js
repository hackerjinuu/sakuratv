// Public address of the website, used for absolute links in the sitemap,
// robots.txt and social previews. Set SITE_URL in production
// (e.g. https://sakuratv.example.com); Vercel's own address is used otherwise.
export const SITE_URL = (
  process.env.SITE_URL
  || process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  || 'http://localhost:3000'
).replace(/\/$/, '');

export const SITE_NAME = 'sakuraTV';
export const SITE_DESCRIPTION = 'Discover anime, track what you watch, keep a watchlist and talk about every episode with the sakuraTV community.';
