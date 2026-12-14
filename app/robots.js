export default function robots() {
  const url = process.env.STORE_URL;
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }, sitemap: url ? new URL('/sitemap.xml', url).href : undefined };
}
