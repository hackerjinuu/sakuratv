/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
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