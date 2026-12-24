import { existsSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

// Hors Docker (`pnpm dev`), les variables viennent du .env à la racine du dépôt.
const envFile = path.join(import.meta.dirname, '../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const isDev = process.env.NODE_ENV === 'development';
const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://localhost:54321');
const supabaseWs = `${supabase.protocol === 'https:' ? 'wss' : 'ws'}://${supabase.host}`;

const csp = [
  "default-src 'self'",
  // Next.js injecte des scripts en ligne ; 'unsafe-eval' ne sert qu'au rechargement à chaud.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase.origin}`,
  // hls.js alimente le lecteur par des URL blob: et un worker.
  `media-src 'self' blob: ${supabase.origin}`,
  "worker-src 'self' blob:",
  `connect-src 'self' ${supabase.origin} ${supabaseWs}${isDev ? ' ws:' : ''}`,
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  transpilePackages: ['@freetube/shared'],
  poweredByHeader: false,
  turbopack: {
    root: path.join(import.meta.dirname, '../..'),
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
  },
  async rewrites() {
    // Adresse publique d'une chaîne : /@identifiant
    return [{ source: '/@:handle', destination: '/channel/:handle' }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
