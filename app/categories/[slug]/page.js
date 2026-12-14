import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { db } from '../../../lib/server';
import { publicProducts, settings, taxonomy } from '../../../lib/catalog';
import { slugify } from '../../../lib/core.mjs';
import { ProductGrid } from '../../shop';
import { StoreProvider } from '../../store-client';

export const dynamic = 'force-dynamic';
const load = cache(async (slug) => {
  const { d } = await db();
  const names = (await taxonomy(d)).categories;
  const category = names.find((name) => (slugify(name) || name) === slug);
  if (!category) notFound();
  return { d, config: await settings(d), category };
});
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { category, config } = await load(slug);
  return { title: category + ' | ' + config.name, description: 'Shop ' + category + ' at ' + config.name + '.',
    alternates: { canonical: '/categories/' + encodeURIComponent(slug) } };
}
export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const { d, config, category } = await load(slug);
  const query = await searchParams;
  const data = await publicProducts(d, { category, page: query.page, sort: query.sort });
  const url = (page) => '/categories/' + encodeURIComponent(slug) + '?page=' + page;
  return <div className="theme" style={{ '--ink': config.primary, '--accent': config.accent, '--paper': config.background }}>
    <StoreProvider config={config}><main className="shell storefront">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>{category}</span></nav>
      <div className="section-head"><h1>{category}</h1><Link href={'/?category=' + encodeURIComponent(category) + '#collections'}>Filter products</Link></div>
      {data.products.length ? <ProductGrid products={data.products} currency={config.currency} /> : <div className="empty">No products on this page.</div>}
      {data.pages > 1 && <nav className="pagination" aria-label="Category pages">
        {data.page > 1 && <Link href={url(data.page - 1)}>Previous</Link>}
        <span>Page {data.page} of {data.pages}</span>
        {data.page < data.pages && <Link href={url(data.page + 1)}>Next</Link>}
      </nav>}
    </main></StoreProvider>
  </div>;
}
