import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', disallow: ['/api/', '/studio', '/settings', '/search'] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
