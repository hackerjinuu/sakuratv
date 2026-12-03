import { ANILUT_HOSTS } from './lib/anilutHosts.mjs';
// Where the backend runs. The browser never talks to it directly: requests to
// /api/* and /uploads/* on this site are forwarded there (same-origin, so the
// login cookies are first-party).
const BACKEND_ORIGIN = (process.env.BACKEND_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');

// Video player domains the browser may load in iframes. Keep in sync with the
// backend's EMBED_ALLOWED_HOSTS (a domain also allows its subdomains).
const EMBED_HOSTS = (process.env.EMBED_ALLOWED_HOSTS || 'youtube.com,youtube-nocookie.com,youtu.be,vimeo.com')
  .split(',')
  .map(h => h.trim().toLowerCase().replace(/^\*\./, ''))
  .filter(h => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h));
const FRAME_SRC = ["'self'", ...ANILUT_HOSTS.map(h => `https://${h}`), ...EMBED_HOSTS.flatMap(h => [`https://${h}`, `https://*.${h}`])].join(' ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        // Only allow-listed players can load in iframes; no other site can frame SakuraTV.
        { key: 'Content-Security-Policy', value: `frame-src ${FRAME_SRC}; frame-ancestors 'self'` },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${BACKEND_ORIGIN}/api/:path*` },
      { source: '/uploads/:path*', destination: `${BACKEND_ORIGIN}/uploads/:path*` },
      // Admin panel (served by the backend) on this origin, so its session cookie is first-party too.
      { source: '/admin', destination: `${BACKEND_ORIGIN}/admin` },
      { source: '/admin/admin.js', destination: `${BACKEND_ORIGIN}/admin/admin.js` },
    ];
  },
  images: {
    // placehold.co (avatar and poster placeholders) serves SVG, which Next.js
    // rejects by default. Allow it, but serve SVGs sandboxed with scripts disabled.
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        // AniList cover and character images (seeded data)
        protocol: 'https',
        hostname: 's4.anilist.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.myanimelist.net',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'myanimelist.cdn-dena.com',
        port: '',
        pathname: '/**',
      },
       {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
         {
        protocol: 'https',
        hostname: 'pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;