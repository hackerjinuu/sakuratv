// Where the backend runs. The browser never talks to it directly: requests to
// /api/* and /uploads/* on this site are forwarded there (same-origin, so the
// login cookies are first-party).
const BACKEND_ORIGIN = (process.env.BACKEND_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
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