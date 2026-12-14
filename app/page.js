import Shop from './shop';
import { StoreProvider } from './store-client';
import { db } from '../lib/server';
import { publicProducts, settings, taxonomy, currencyDefault } from '../lib/catalog';
import { defaultSettings } from '../lib/core.mjs';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const config = await settings().catch(() => defaultSettings);
  return { title: config.seoTitle || config.name, description: config.seoDescription || config.headline,
    openGraph: { title: config.seoTitle || config.name, description: config.seoDescription || config.headline,
      images: [config.heroImage || '/macmarket-hero.webp'] },
    alternates: { canonical: '/' }, verification: config.googleVerification ? { google: config.googleVerification } : undefined,
    icons: config.favicon ? { icon: config.favicon } : undefined,
  };
}
export default async function Page({ searchParams }) {
  const query = Object.fromEntries(Object.entries(await searchParams).filter(([, value]) => typeof value === 'string'));
  let config = { ...defaultSettings, currency: currencyDefault() };
  let data = { products: [], page: 1, pages: 1, total: 0 };
  let facets = { categories: [], brands: [], subcategories: [] };
  let available = false;
  let collections = {};
  try {
    const { d } = await db();
    config = await settings(d);
    [data, facets] = await Promise.all([publicProducts(d, query), taxonomy(d)]);
    const sections = config.sections.filter(({ enabled, kind }) => enabled && kind !== 'catalogue' && kind !== 'categories');
    if (!Object.values(query).some(Boolean)) {
      collections = Object.fromEntries(await Promise.all(sections.map(async ({ kind }) =>
        [kind, (await publicProducts(d, { section: kind })).products])));
    }
    available = true;
  } catch (error) { console.error('Catalogue unavailable', error.name, error.code || ''); }
  const structured = {
    '@context': 'https://schema.org', '@type': 'Organization', name: config.name,
    url: process.env.STORE_URL, logo: config.logo || undefined, email: config.email || undefined,
    sameAs: config.social.filter((link) => link.url.startsWith('https://')).map((link) => link.url),
  };
  return <div className="theme" style={{ '--ink': config.primary, '--accent': config.accent, '--paper': config.background }}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, '\\u003c') }} />
    <StoreProvider config={config}><Shop {...{ config, query, data, facets, collections, available }} /></StoreProvider>
  </div>;
}
