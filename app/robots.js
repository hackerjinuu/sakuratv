import { SITE_URL } from '@/lib/site';

/** /robots.txt: search engines may index public pages, not account or admin pages. */
export default function robots() {
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin', '/my-profile', '/manage-comments', '/reset-password', '/verify-email', '/forgot-password', '/stream-sources'],
    }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
