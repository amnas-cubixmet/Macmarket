import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { db } from '../../../lib/server';
import { publicBySlug, publicProducts, settings } from '../../../lib/catalog';
import { Gallery, ProductActions, RecentlyViewed, StoreProvider } from '../../store-client';
import { ProductGrid } from '../../shop';

export const dynamic = 'force-dynamic';
const load = cache(async (slug) => {
  const { d } = await db();
  const [p, config] = await Promise.all([publicBySlug(d, slug), settings(d)]);
  if (!p) notFound();
  return { d, p, config };
});
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { p, config } = await load(slug);
  return { title: p.seoTitle || p.name + ' | ' + config.name, description: p.seoDescription || p.summary || p.description.slice(0, 160),
    alternates: { canonical: '/products/' + p.slug },
    openGraph: { title: p.name, description: p.summary || p.description.slice(0, 160), images: p.images || [] } };
}
export default async function ProductPage({ params }) {
  const { slug } = await params;
  const { d, p, config } = await load(slug);
  const { products } = await publicProducts(d, { category: p.category, section: 'related' });
  const related = products.filter((entry) => entry._id !== p._id).slice(0, 4);
  const base = process.env.STORE_URL;
  const availability = p.variants?.length ? p.variants.some((v) => v.stock) : p.stock > 0;
  const productUrl = base ? new URL('/products/' + p.slug, base).href : undefined;
  const offers = p.variants?.length ? {
    '@type': 'AggregateOffer', priceCurrency: config.currency, lowPrice: Math.min(...p.variants.map((v) => v.priceMinor)) / 100,
    highPrice: Math.max(...p.variants.map((v) => v.priceMinor)) / 100, offerCount: p.variants.length,
  } : { '@type': 'Offer', url: productUrl, price: p.priceMinor / 100, priceCurrency: config.currency,
    availability: 'https://schema.org/' + (availability ? 'InStock' : 'OutOfStock') };
  const structured = [{
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images, description: p.summary || p.description, offers,
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
  }];
  if (base) structured.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: base },
    { '@type': 'ListItem', position: 2, name: p.category, item: new URL('/?category=' + encodeURIComponent(p.category), base).href },
    { '@type': 'ListItem', position: 3, name: p.name, item: productUrl },
  ] });
  return <div className="theme" style={{ '--ink': config.primary, '--accent': config.accent, '--paper': config.background }}>
    <StoreProvider config={config}><main className="shell storefront">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, '\\u003c') }} />
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span>
        <Link href={'/?category=' + encodeURIComponent(p.category) + '#collections'}>{p.category}</Link><span>/</span><span>{p.name}</span></nav>
      <section className="product-detail"><Gallery product={p} /><div className="product-info">
        <p className="subtle">{p.brand || p.category}</p><h1>{p.name}</h1>{p.summary && <p>{p.summary}</p>}
        <ProductActions product={p} />
      </div></section>
      {p.description && <section className="collection prose"><h2>Product details</h2><p>{p.description}</p></section>}
      {!!p.specifications?.length && <section className="collection"><h2>Specifications</h2><dl className="specs">
        {p.specifications.map((entry, index) => <div key={index}><dt>{entry.name}</dt><dd>{entry.value}</dd></div>)}
      </dl></section>}
      {(config.delivery || config.returns || config.deliveryEstimate) && <section className="collection">
        <h2>Delivery and returns</h2>{config.deliveryEstimate && <p>{config.deliveryEstimate}</p>}
        {config.delivery && <Link href="/info/delivery">Delivery policy</Link>}{' '}{config.returns && <Link href="/info/returns">Return policy</Link>}
      </section>}
      {!!related.length && <section className="collection"><h2>Related products</h2><ProductGrid products={related} currency={config.currency} /></section>}
      <RecentlyViewed current={p._id} />
    </main></StoreProvider>
  </div>;
}
