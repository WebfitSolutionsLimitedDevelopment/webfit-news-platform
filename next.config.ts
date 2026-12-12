import type { NextConfig } from 'next';

const baseHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];
const securityHeaders = [...baseHeaders, { key: 'X-Frame-Options', value: 'DENY' }];
// The e-paper front page on its own (/epaper/cover/...) is shown inside the homepage, so only our own site may frame it.
const ownFrameHeaders = [...baseHeaders, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" }];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/api/admin/media': ['./public/brand-watermark.png'],
    '/api/admin/assignments/**': ['./public/webfit-volunteer-logo.jpg', './node_modules/@fontsource/noto-sans/files/*-400-normal.woff'],
    '/api/volunteer': ['./public/webfit-volunteer-logo.jpg', './node_modules/@fontsource/noto-sans/files/*-400-normal.woff'],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'webfitnews.co.nz' },
      { protocol: 'https', hostname: '*.supabase.co' },
    ],
  },
  async headers() {
    return [
      { source: '/:path((?!epaper/cover/).*)', headers: securityHeaders },
      { source: '/epaper/cover/:key', headers: ownFrameHeaders },
    ];
  },
  async redirects() {
    return [
      { source: '/ilikepdf', destination: '/ilikemypdf', permanent: true },
      { source: '/add-your-logo', destination: '/addYourLogo', permanent: true },
    ];
  },
};

export default nextConfig;
