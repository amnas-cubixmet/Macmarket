import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { CardActions } from './store-client';
import { imageUrl, money } from '../lib/display';
import { slugify } from '../lib/core.mjs';

export function ProductGrid({ products, currency }) {
  return <div className="products">{products.map((product) => {
    const price = product.variants?.length ? Math.min(...product.variants.map((variant) => variant.priceMinor)) : product.priceMinor;
    const discount = !product.variants?.length && product.originalPriceMinor > price
      ? Math.floor((product.originalPriceMinor - price) * 100 / product.originalPriceMinor) : 0;
    return <article className="product" key={product._id}>
      <Link className="product-photo" href={'/products/' + product.slug}>
        {product.images?.[0] ? <img src={imageUrl(product.images[0], 480)} loading="lazy" alt={product.name}
          srcSet={imageUrl(product.images[0], 300) + ' 300w, ' + imageUrl(product.images[0], 480) + ' 480w, ' + imageUrl(product.images[0], 640) + ' 640w'}
          sizes="(max-width: 600px) 46vw, (max-width: 900px) 30vw, 280px" /> : <span>Image unavailable</span>}
        {discount > 0 && <b className="discount">−{discount}%</b>}
      </Link>
      <div className="product-meta"><small>{product.brand || product.category}</small>
        <h3><Link href={'/products/' + product.slug}>{product.name}</Link></h3>
        <p>{product.variants?.length > 1 && 'From '}<strong>{money(price, currency)}</strong>
          {discount > 0 && <del>{money(product.originalPriceMinor, currency)}</del>}</p>
        <CardActions product={product} />
      </div>
    </article>;
  })}</div>;
}

export function Catalog({ data, facets, query, currency, available, title = 'Browse the store' }) {
  const params = (page) => {
    const values = new URLSearchParams(Object.entries(query).filter(([, value]) => typeof value === 'string' && value));
    values.set('page', String(page));
    return '/?' + values.toString() + '#collections';
  };
  return <section id="collections" className="collection">
    <div className="section-head"><h2>{title}</h2><span>{available && new Intl.NumberFormat('en').format(data.total) + ' products'}</span></div>
    <form className="filters" method="GET" action="/#collections" id="search" role="search">
      <label className="search-field">Search products<div><Search size={19} /><input name="q" placeholder="Product, brand or keyword" maxLength={80} defaultValue={query.q || ''} /></div></label>
      <label>Category<select name="category" defaultValue={query.category || ''}><option value="">All categories</option>{facets.categories.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>Sort by<select name="sort" defaultValue={query.sort || 'featured'}>
        <option value="featured">Featured</option><option value="newest">Newest</option><option value="low">Price low to high</option>
        <option value="high">Price high to low</option><option value="best">Best selling</option>
      </select></label>
      <details className="advanced-filters" open={Boolean(query.min || query.max || query.brand || query.subcategory || query.variant || query.available || query.offer)}>
        <summary>More filters</summary><div className="formgrid">
          <label>Minimum price<input name="min" type="number" min="0" step="0.01" defaultValue={query.min || ''} /></label>
          <label>Maximum price<input name="max" type="number" min="0" step="0.01" defaultValue={query.max || ''} /></label>
          <label>Brand<select name="brand" defaultValue={query.brand || ''}><option value="">All brands</option>{facets.brands.map((name) => <option key={name}>{name}</option>)}</select></label>
          <label>Subcategory<select name="subcategory" defaultValue={query.subcategory || ''}><option value="">All subcategories</option>{facets.subcategories.map((name) => <option key={name}>{name}</option>)}</select></label>
          <label>Option<input name="variant" maxLength={80} defaultValue={query.variant || ''} /></label>
          <label className="check"><input type="checkbox" name="available" value="1" defaultChecked={query.available === '1'} /> In stock</label>
          <label className="check"><input type="checkbox" name="offer" value="1" defaultChecked={query.offer === '1'} /> On offer</label>
        </div>
      </details>
      <button className="primary" type="submit">Find products</button>
      {Object.values(query).some(Boolean) && <Link className="clear-filters" href="/#collections">Clear filters</Link>}
    </form>
    {!available ? <div className="empty" role="status">The catalogue is temporarily unavailable.</div>
      : data.products.length ? <ProductGrid products={data.products} currency={currency} />
        : <div className="empty">{data.total ? 'This page has no products.' : 'No products match your search.'}</div>}
    {data.pages > 1 && <nav className="pagination" aria-label="Product pages">
      {data.page > 1 && <Link href={params(data.page - 1)}>Previous</Link>}
      <span>Page {data.page} of {data.pages}</span>
      {data.page < data.pages && <Link href={params(data.page + 1)}>Next</Link>}
    </nav>}
  </section>;
}

export default function Shop({ config, data, facets, collections, query, available }) {
  return <main className="shell storefront">
    <section className="hero">
      <div className="hero-copy"><h1>{config.headline}</h1>
        {config.intro && <p>{config.intro}</p>}
        {config.heroButton && config.heroLink && <a className="primary" href={config.heroLink}>{config.heroButton}<ArrowRight size={18} /></a>}
      </div>
      <picture className="hero-art">
        {config.mobileHeroImage && <source media="(max-width: 600px)" srcSet={imageUrl(config.mobileHeroImage, 850)} />}
        <img src={config.heroImage ? imageUrl(config.heroImage, 1450) : '/macmarket-hero.webp'} alt="" fetchPriority="high" />
      </picture>
    </section>
    {config.sections.filter((section) => section.enabled).map(({ kind, title }) => {
      if (kind === 'categories') return <section key={kind} id="categories" className="collection">
        <div className="section-head"><h2>{title}</h2></div>
        {facets.categories.length ? <div className="category-links">{facets.categories.map((category) =>
          <Link key={category} href={'/categories/' + encodeURIComponent(slugify(category) || category)}>
            {category}<ArrowRight size={16} /></Link>)}</div> : <p className="subtle">Categories appear when products are published.</p>}
      </section>;
      if (kind === 'catalogue') return <Catalog key={kind} data={data} facets={facets} query={query}
        currency={config.currency} available={available} title={title} />;
      const items = collections[kind];
      if (!items?.length) return null;
      return <section key={kind} className="collection"><div className="section-head"><h2>{title}</h2></div>
        <ProductGrid products={items} currency={config.currency} /></section>;
    })}
  </main>;
}
