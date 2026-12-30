const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://amairafruits.com';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/checkout', '/payment', '/account'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
