import { db } from '../lib/server';
import { slugify } from '../lib/core.mjs';
import { publicFilter, settings } from '../lib/catalog';

export const dynamic = 'force-dynamic';
export default async function sitemap() {
  const base = process.env.STORE_URL;
  if (!base) return [];
  const entries = [{ url: new URL('/', base).href }];
  try {
    const { d } = await db();
    const config = await settings(d);
    for (const slug of ['about', 'privacy', 'terms', 'returns', 'delivery']) {
      if (config[slug]) entries.push({ url: new URL('/info/' + slug, base).href });
    }
    const categories = await d.collection('products').distinct('category', publicFilter);
    for (const category of categories.filter(Boolean)) {
      entries.push({ url: new URL('/categories/' + encodeURIComponent(slugify(category) || category), base).href });
    }
    const cursor = d.collection('products').find(publicFilter, { projection: { slug: 1, updatedAt: 1, createdAt: 1 } }).limit(45000);
    for await (const row of cursor) {
      entries.push({ url: new URL('/products/' + (row.slug || row._id), base).href, lastModified: row.updatedAt || row.createdAt });
    }
  } catch (error) { console.error('Sitemap catalogue unavailable', error.name); }
  return entries;
}
