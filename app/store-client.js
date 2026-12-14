'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Grid2X2, Heart, Home, Search, ShoppingBag, X } from 'lucide-react';

import { imageUrl, money } from '../lib/display';

const Store = createContext(null);
const emptyAddress = { name: '', phone: '', email: '', address: '', city: '', region: '', postalCode: '', country: '', instructions: '' };
const keyOf = ({ id, sku }) => id + ':' + (sku || '');
export async function api(input) {
  const response = await fetch('/api/store', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

export function StoreProvider({ config, children }) {
  const [items, setItems] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [recent, setRecent] = useState([]);
  const [drawer, setDrawer] = useState('');
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem('macmarket-cart-v2') || 'null');
        const prior = JSON.parse(localStorage.getItem('macmarket-cart') || '{}');
        setItems((Array.isArray(saved) ? saved : Object.entries(prior).map(([id, qty]) => ({ id, qty })))
          .filter((item) => item?.qty > 0 && /^[a-f0-9]{24}$/.test(item.id)).slice(0, 30));
        setWishlist(JSON.parse(localStorage.getItem('macmarket-wishlist') || '[]'));
        setRecent(JSON.parse(localStorage.getItem('macmarket-recent') || '[]'));
      } catch { /* An invalid local cache can be rebuilt. */ }
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem('macmarket-cart-v2', JSON.stringify(items));
      localStorage.setItem('macmarket-wishlist', JSON.stringify(wishlist));
      localStorage.setItem('macmarket-recent', JSON.stringify(recent));
    } catch { /* This visit still works when storage is disabled. */ }
  }, [items, wishlist, recent, ready]);
  function quantity(product, sku, amount) {
    const max = sku ? product.variants?.find((entry) => entry.sku === sku)?.stock : product.stock;
    const line = { id: product._id, sku: sku || '' };
    setItems((previous) => {
      const current = previous.find((item) => keyOf(item) === keyOf(line));
      const qty = Math.max(0, Math.min(max || 0, 20, (current?.qty || 0) + amount));
      if (current) return previous.map((item) => keyOf(item) === keyOf(line) ? { ...item, qty } : item).filter((item) => item.qty);
      return qty && previous.length < 30 ? [...previous, { ...line, qty }] : previous;
    });
    if (amount > 0 && max) setNotice(product.name + ' added to bag.');
  }
  function toggle(id) {
    setWishlist((previous) => previous.includes(id) ? previous.filter((entry) => entry !== id) : [id, ...previous].slice(0, 30));
  }
  const count = items.reduce((total, item) => total + item.qty, 0);
  const bag = () => setDrawer('bag');
  const saved = () => setDrawer('favorites');
  return <Store.Provider value={{ quantity, toggle, wishlist, bag, recent, setRecent, ready, config }}>
    {config.announcement && <div className="announcement">{config.announcement}</div>}
    <header className="store-header">
      <div className="nav shell">
        <Link className="brand" href="/">
          {config.logo ? <img src={imageUrl(config.logo, 220)} alt={config.name} /> : <><span className="brand-mark" aria-hidden="true">M</span>{config.name}</>}
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/#collections">Shop</Link><Link href="/#categories">Categories</Link>
          {config.navigation.map((link) => <a href={link.url} key={link.label}>{link.label}</a>)}
        </nav>
        <div className="nav-actions">
          <Link href="/#search" aria-label="Search"><Search size={21} /></Link>
          <button type="button" onClick={saved} aria-label="Wishlist"><Heart size={21} /></button>
          <button type="button" onClick={bag} aria-label={'Shopping bag, ' + count + ' items'}><ShoppingBag size={21} /> <span>{count}</span></button>
        </div>
      </div>
    </header>
    {children}
    <footer className="site-footer"><div className="shell footer-inner">
      <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">M</span>{config.name}</Link>
      {config.footer && <p>{config.footer}</p>}
      <div className="footer-links">
        {Object.entries({ about: 'About', delivery: 'Delivery', returns: 'Returns', privacy: 'Privacy', terms: 'Terms' })
          .map(([slug, title]) => config[slug] && <Link href={'/info/' + slug} key={slug}>{title}</Link>)}
        {config.email && <a href={'mailto:' + config.email}>Email</a>}
        {config.whatsapp && <a href={'https://wa.me/' + config.whatsapp}>WhatsApp</a>}
        {config.social.map((link) => <a href={link.url} key={link.label}>{link.label}</a>)}
      </div>
      <small>© {new Date().getFullYear()} {config.name}</small>
    </div></footer>
    <nav className="mobile-nav" aria-label="Mobile shortcuts">
      <Link href="/"><Home size={19} /> Home</Link><Link href="/#categories"><Grid2X2 size={19} /> Categories</Link>
      <Link href="/#search"><Search size={19} /> Search</Link><button onClick={saved}><Heart size={19} /> Wishlist</button>
      <button onClick={bag}><ShoppingBag size={19} /> Bag {count ? '(' + count + ')' : ''}</button>
    </nav>
    <div className="visually-hidden" role="status">{notice}</div>
    {drawer && <Drawer mode={drawer} close={() => setDrawer('')} config={config} items={items} setItems={setItems} wishlist={wishlist} />}
  </Store.Provider>;
}

function useProductList(ids) {
  const [result, setResult] = useState({ ids: '', list: [], error: '' });
  useEffect(() => {
    if (!ids) return;
    const controller = new AbortController();
    fetch('/api/store?mode=bag&ids=' + encodeURIComponent(ids), { signal: controller.signal })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        setResult({ ids, list: data.products, error: '' });
      }).catch((err) => { if (err.name !== 'AbortError') setResult({ ids, list: [], error: err.message }); });
    return () => controller.abort();
  }, [ids]);
  return ids && ids === result.ids ? { ...result, loading: false } : { list: [], error: '', loading: Boolean(ids) };
}
function Drawer({ mode, close, config, items, setItems, wishlist }) {
  const dialog = useRef(null);
  const keyRef = useRef('');
  const pending = useRef(false);
  const { quantity, toggle } = useContext(Store);
  const [submission, setSubmission] = useState(null);
  const [quote, setQuote] = useState(null);
  const [coupon, setCoupon] = useState('');
  const [method, setMethod] = useState('delivery');
  const [address, setAddress] = useState({ ...emptyAddress, country: config.country || '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const ids = (mode === 'bag' ? [...new Set(items.map((line) => line.id))] : wishlist).join(',');
  const { list, loading, error } = useProductList(ids);
  useEffect(() => { dialog.current.showModal(); }, []);
  const total = items.reduce((sum, line) => {
    const product = list.find((p) => p._id === line.id);
    const selected = line.sku ? product?.variants?.find((item) => item.sku === line.sku) : product;
    return sum + (selected?.priceMinor || 0) * line.qty;
  }, 0);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true); setMessage('');
    const payload = { items, coupon, method, location: { country: address.country, region: address.region } };
    try {
      if (!quote) {
        setQuote(await api({ action: 'quote', ...payload }));
        return;
      }
      if (!keyRef.current) {
        const identity = JSON.stringify({ ...payload, address });
        const fingerprintBytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(identity));
        const fingerprint = Array.from(new Uint8Array(fingerprintBytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
        let attempt;
        try { attempt = JSON.parse(sessionStorage.getItem('macmarket-attempt') || 'null'); } catch { /* New attempt. */ }
        keyRef.current = attempt?.fingerprint === fingerprint ? attempt.key : crypto.randomUUID();
        try { sessionStorage.setItem('macmarket-attempt', JSON.stringify({ fingerprint, key: keyRef.current })); } catch { /* Current tab can still retry. */ }
      }
      const result = await api({ action: 'order', ...payload,
        key: keyRef.current, expectedMinor: quote.totalMinor, currency: quote.currency, customer: address,
      });
      setSubmission(result.id);
      setItems([]);
      setQuote(null);
      try { sessionStorage.removeItem('macmarket-attempt'); } catch { /* The successful order reference is already available. */ }
    } catch (err) {
      setMessage(err.message);
      if (err.message.includes('total changed')) setQuote(null);
    } finally { pending.current = false; setBusy(false); }
  }

  return <dialog className="bag-drawer" ref={dialog} onCancel={close} onClick={(event) => { if (event.target === dialog.current) close(); }}>
    <section className="drawer-inner">
      <div className="row"><h2>{mode === 'bag' ? 'Shopping bag' : 'Wishlist'}</h2>
        <button type="button" className="icon-button" onClick={close} aria-label="Close"><X /></button></div>
      {loading && <p role="status">Loading…</p>}{error && <p role="alert">{error}</p>}
      {mode === 'favorites' && (!loading && !wishlist.length ? <p>Your wishlist is empty.</p> : list.map((p) =>
        <div className="bag-line" key={p._id}><Link href={'/products/' + p.slug} onClick={close}>{p.name}</Link>
          <button onClick={() => toggle(p._id)}>Remove</button></div>))}
      {mode === 'bag' && <>
        {submission && <p role="status" className="confirmation">Order received. Reference <strong>{submission}</strong></p>}
        {!items.length && !submission && <p>Your bag is empty.</p>}
        {items.map((line) => {
          const p = list.find((product) => product._id === line.id);
          const v = line.sku ? p?.variants?.find((variant) => variant.sku === line.sku) : p;
          return <div className="bag-line" key={keyOf(line)}>
            <div><strong>{p ? p.name : loading ? 'Loading item…' : 'Unavailable item'}</strong>
              {line.sku && v?.name && <div>{v.name}</div>}{v && <div>{money(v.priceMinor, config.currency)}</div>}</div>
            {p && v && <div className="quantity">
              <button disabled={busy} onClick={() => { setQuote(null); quantity(p, line.sku, -1); }} aria-label="Decrease quantity">−</button>
              <span>{line.qty}</span><button disabled={busy || line.qty >= v.stock} onClick={() => { setQuote(null); quantity(p, line.sku, 1); }} aria-label="Increase quantity">+</button>
            </div>}
            <button disabled={busy} onClick={() => { setQuote(null); setItems((previous) => previous.filter((item) => keyOf(item) !== keyOf(line))); }}>Remove</button>
          </div>;
        })}
        {!!items.length && <><p className="row"><strong>Subtotal</strong><strong>{money(quote?.subtotal ?? total, config.currency)}</strong></p>
          {config.cod ? <form onSubmit={submit}>
            <label>Coupon code<input value={coupon} disabled={busy} onChange={(e) => { setCoupon(e.target.value); setQuote(null); }} /></label>
            {config.pickup && <label>Fulfilment<select value={method} disabled={busy} onChange={(e) => { setMethod(e.target.value); setQuote(null); }}>
              <option value="delivery">Delivery</option><option value="pickup">Store pickup</option>
            </select></label>}
            {method === 'delivery' && <div className="formgrid">
              <label>Country code<input maxLength={2} value={address.country} disabled={busy}
                required={Boolean(config.country || config.zones.length)} autoComplete="country" onChange={(event) => {
                  keyRef.current = ''; setQuote(null); setAddress({ ...address, country: event.target.value.toUpperCase() });
                }} /></label>
              <label>State or emirate<input value={address.region} disabled={busy} autoComplete="address-level1" onChange={(event) => {
                keyRef.current = ''; setQuote(null); setAddress({ ...address, region: event.target.value });
              }} /></label>
            </div>}
            {quote && <>
              <p className="row"><span>Discount</span><span>{money(quote.discount, config.currency)}</span></p>
              <p className="row"><span>Delivery</span><span>{money(quote.delivery, config.currency)}</span></p>
              {quote.tax > 0 && <p className="row"><span>Tax</span><span>{money(quote.tax, config.currency)}</span></p>}
              {quote.estimate && <p>{quote.estimate}</p>}
              <p className="row"><strong>Total payable</strong><strong>{money(quote.totalMinor, config.currency)}</strong></p>
              {[
                ['name', 'Full name', 'text', 'name', true], ['phone', 'Mobile number', 'tel', 'tel', true],
                ['email', 'Email (optional)', 'email', 'email', false], ['address', 'Address', 'text', 'street-address', true],
                ['city', 'City', 'text', 'address-level2', method === 'delivery'], ['postalCode', 'Postal code', 'text', 'postal-code', false],
                ['instructions', 'Delivery instructions (optional)', 'text', 'off', false],
              ].filter(([key]) => method !== 'pickup' || ['name', 'phone', 'email', 'instructions'].includes(key)).map(([key, label, type, auto, required]) => <label key={key}>{label}<input type={type} autoComplete={auto}
                value={address[key]} maxLength={key === 'country' ? 2 : undefined} required={required} disabled={busy}
                onChange={(e) => { keyRef.current = ''; setAddress({ ...address, [key]: e.target.value }); }} /></label>)}
              <p>Cash on delivery</p>
            </>}
            <button className="primary" disabled={busy || loading || items.some((line) => !list.some((item) => item._id === line.id))}>
              {busy ? 'Please wait…' : quote ? 'Place order' : 'Review checkout'}</button>
          </form> : <p>Ordering is currently unavailable.</p>}</>}
      </>}
      {message && <p role="alert">{message}</p>}
    </section>
  </dialog>;
}
export function CardActions({ product }) {
  const { quantity, wishlist, toggle, bag } = useContext(Store);
  const soldOut = product.variants?.length ? !product.variants.some((variant) => variant.stock) : !product.stock;
  return <div className="row card-actions">
    {product.variants?.length ? <Link href={'/products/' + product.slug}>Choose options <ArrowUpRight size={14} /></Link> :
      <button type="button" className="outline" disabled={soldOut} onClick={() => { quantity(product, '', 1); bag(); }}>
        {soldOut ? 'Sold out' : 'Add to bag'}</button>}
    <button className="icon-button" type="button" aria-label={'Save ' + product.name} aria-pressed={wishlist.includes(product._id)} onClick={() => toggle(product._id)}><Heart size={20} /></button>
  </div>;
}

export function ProductActions({ product }) {
  const { quantity, wishlist, toggle, bag, config, setRecent, ready } = useContext(Store);
  const [sku, setSku] = useState(product.variants?.[0]?.sku || '');
  const [qty, setQty] = useState(1);
  const selected = sku ? product.variants.find((variant) => variant.sku === sku) : product;
  useEffect(() => {
    if (ready) setRecent((previous) => [product._id, ...previous.filter((id) => id !== product._id)].slice(0, 8));
  }, [product._id, ready, setRecent]);
  return <section className="purchase-controls">
    <p className="detail-price"><strong>{money(selected.priceMinor, config.currency)}</strong>
      {!sku && product.originalPriceMinor > product.priceMinor && <del>{money(product.originalPriceMinor, config.currency)}</del>}</p>
    {product.variants?.length > 0 && <label>Options
      <select value={sku} onChange={(e) => { setSku(e.target.value); setQty(1); }}>{product.variants.map((variant) =>
        <option key={variant.sku} value={variant.sku}>{variant.name}{variant.stock ? '' : ' (sold out)'}</option>)}</select></label>}
    <p>{selected.stock ? 'In stock' : 'Out of stock'}</p>
    <div className="buy-row">
      <label>Quantity<input type="number" min="1" max={selected.stock || 1} value={qty}
        onChange={(event) => setQty(Math.max(1, Math.min(selected.stock || 1, Number(event.target.value) || 1)))} /></label>
      <button className="primary" disabled={!selected.stock} onClick={() => { quantity(product, sku, qty); bag(); }}>Add to bag</button>
      <button className="outline" disabled={!selected.stock || !config.cod} onClick={() => { quantity(product, sku, qty); bag(); }}>Buy now</button>
      <button className="icon-button" aria-pressed={wishlist.includes(product._id)} aria-label="Save to wishlist" onClick={() => toggle(product._id)}><Heart size={21} /></button>
    </div>
    {config.whatsapp && <p><a href={'https://wa.me/' + config.whatsapp + '?text=' + encodeURIComponent('Hello, I would like to enquire about ' + product.name + '.')}>Ask about this product on WhatsApp</a></p>}
    <button className="text-button" onClick={() => {
      if (navigator.share) navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
      else navigator.clipboard?.writeText(window.location.href).then(() => window.alert('Product link copied.')).catch(() => {});
    }}>Share product</button>
  </section>;
}
export function Gallery({ product }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const touch = useRef(0);
  const images = product.images || [];
  if (!images.length) return <div className="gallery-main"><span>Image unavailable</span></div>;
  return <div className="gallery">
    <button type="button" className={'gallery-main ' + (zoom ? 'zoomed' : '')} aria-label={product.name + (zoom ? ': zoom out' : ': enlarge image')}
       onClick={() => setZoom(!zoom)} onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const distance = touch.current - e.changedTouches[0].clientX;
        if (Math.abs(distance) > 48) { setIndex(Math.max(0, Math.min(images.length - 1, index + Math.sign(distance)))); setZoom(false); }
      }}>
      <img src={imageUrl(images[index], zoom ? 1500 : 900)} alt={product.name} />
    </button>
    {images.length > 1 && <div className="thumbs">{images.map((image, item) =>
      <button key={image} type="button" aria-label={'Show photo ' + (item + 1)} aria-pressed={item === index}
        onClick={() => { setIndex(item); setZoom(false); }}><img src={imageUrl(image, 140)} alt="" /></button>)}</div>}
  </div>;
}
export function RecentlyViewed({ current }) {
  const { recent } = useContext(Store);
  const { list } = useProductList(recent.filter((id) => id !== current).join(','));
  if (!list.length) return null;
  return <section className="collection"><h2>Recently viewed</h2><div className="recent-links">
    {list.map((product) => <Link key={product._id} href={'/products/' + product.slug}>{product.name}</Link>)}
  </div></section>;
}
