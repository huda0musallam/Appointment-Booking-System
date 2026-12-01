import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    const backendApiUrl = process.env.BACKEND_API_URL?.replace(/\/+$/, '');
    if (!backendApiUrl) return { beforeFiles: [] };

    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${backendApiUrl}/api/:path*`,
        },
      ],
    };
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
