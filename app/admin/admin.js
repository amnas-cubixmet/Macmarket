'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { imageUrl, money } from '../../lib/display';
import { statuses, transitions } from '../../lib/core.mjs';
import { api } from '../store-client';

const tabs = ['Dashboard', 'Products', 'Inventory', 'Collections', 'Orders', 'Customers', 'Coupons', 'Media', 'Website', 'Delivery'];
const emptyProduct = {
  name: '', sku: '', slug: '', category: '', subcategory: '', brand: '', price: '', originalPrice: '', cost: '',
  stock: '', lowStock: 5, summary: '', description: '', images: [], variants: [], specifications: [],
  active: true, archived: false, featured: false, newArrival: false, tags: [], seoTitle: '', seoDescription: '',
};
const blankCoupon = { code: '', type: 'percent', value: 10, minimumMinor: 0, usageLimit: 0,
  category: '', productId: '', firstOrder: false, active: true, expires: '' };
const date = (value) => value ? new Date(value).toISOString().slice(0, 10) : '';
function downloadCsv(filename, rows) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const data = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Field({ label, value, set, type = 'text', required = false, list, step, min }) {
  return <label>{label}<input {...{ type, required, list, step, min }} value={value ?? ''} onChange={(e) => set(e.target.value)} /></label>;
}
function Toggle({ label, value, set }) {
  return <label className="check"><input type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.target.checked)} />{label}</label>;
}
function Text({ label, value, set }) {
  return <label>{label}<textarea value={value || ''} onChange={(e) => set(e.target.value)} /></label>;
}
function Upload({ multiple = false, disabled, onUpload, label = 'Choose images' }) {
  const [progress, setProgress] = useState(null);
  async function send(files) {
    if (!files?.length || disabled || progress !== null) return;
    setProgress(0);
    try {
      await onUpload(Array.from(files), (file) => new Promise((resolve, reject) => {
        const data = new FormData(); data.append('file', file);
        const xhr = new XMLHttpRequest(); xhr.open('POST', '/api/store');
        xhr.responseType = 'json';
        xhr.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round(event.loaded * 100 / event.total)); };
        xhr.onload = () => xhr.status >= 200 && xhr.status < 300
          ? resolve(xhr.response.url) : reject(new Error(xhr.response?.error || 'Image upload failed.'));
        xhr.onerror = () => reject(new Error('Image upload failed. Check your connection.'));
        xhr.send(data);
      }));
    } finally { setProgress(null); }
  }
  return <div className="upload-area" onDragOver={(e) => e.preventDefault()}
    onDrop={(e) => { e.preventDefault(); send(e.dataTransfer.files); }}>
    <label>{label}<input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple}
      disabled={disabled || progress !== null} onChange={(e) => { send(e.target.files); e.target.value = ''; }} /></label>
    {progress !== null && <progress value={progress} max="100" aria-label="Upload progress" />}
  </div>;
}
function Pager({ data, setPage }) {
  if (data.pages <= 1 || !data.pages) return null;
  return <div className="pagination">
    <button disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>Previous</button>
    <span>Page {data.page} of {data.pages}</span>
    <button disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Next</button>
  </div>;
}

function ProductEditor({ data, run, busy, refresh }) {
  const [form, setForm] = useState(emptyProduct);
  const [editing, setEditing] = useState(null);
  const [revision, setRevision] = useState('');
  const [selected, setSelected] = useState([]);
  const config = data.config;
  if (!config) return null;
  const rows = data.rows || [];
  const field = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  function edit(row, duplicate = false) {
    setForm({
      ...emptyProduct, ...row, price: row.priceMinor / 100,
      originalPrice: row.originalPriceMinor == null ? '' : row.originalPriceMinor / 100,
      cost: row.costMinor == null ? '' : row.costMinor / 100,
      ...(duplicate && { name: row.name + ' (copy)', sku: '', slug: '', active: false, archived: false }),
      variants: (row.variants || []).filter(() => !duplicate).map((v) => ({ ...v, price: v.priceMinor / 100 })),
    });
    setEditing(duplicate ? null : row._id);
    setRevision(row.updatedAt || row.createdAt || '');
    document.getElementById('product-editor').scrollIntoView({ behavior: 'smooth' });
  }
  function reset() { setForm(emptyProduct); setEditing(null); setRevision(''); }
  function changeRow(key, index, values) {
    field(key, form[key].map((entry, i) => i === index ? { ...entry, ...values } : entry));
  }
  function upload(files, send) {
    return run(async () => {
      for (const file of files.slice(0, 6 - form.images.length)) {
        const url = await send(file);
        setForm((previous) => ({ ...previous, images: [...new Set([...previous.images, url])] }));
      }
    }, 'Images uploaded. Save the product to apply them.');
  }
  return <>
    <section className="panel" id="product-editor"><h2>{editing ? 'Edit product' : 'Add product'}</h2>
      <form onSubmit={(event) => {
        event.preventDefault();
        run(async () => { await api({ action: 'saveProduct', id: editing, revision, product: form }); reset(); await refresh(); }, 'Product saved.');
      }}>
        <div className="formgrid">
          {[
            ['name', 'Product name', 'text', true], ['sku', 'SKU'], ['slug', 'URL slug'], ['category', 'Category', 'text', true, 'categories'],
            ['subcategory', 'Subcategory', 'text', false, 'subcategories'], ['brand', 'Brand', 'text', false, 'brands'],
            ['price', 'Selling price (' + config.currency + ')', 'number', true], ['originalPrice', 'Original price', 'number'],
            ['cost', 'Purchase cost', 'number'], ['stock', 'Stock quantity', 'number', true], ['lowStock', 'Low stock threshold', 'number'],
            ['summary', 'Short description'], ['seoTitle', 'SEO title'], ['seoDescription', 'SEO description'],
          ].map(([key, label, type, required, list]) => <Field key={key} {...{ label, type, required, list }} min={type === 'number' ? 0 : undefined}
            step={type === 'number' ? (key === 'stock' || key === 'lowStock' ? '1' : '0.01') : undefined}
            value={form[key]} set={(value) => field(key, value)} />)}
          {Object.entries(data.taxonomy || {}).map(([kind, entries]) => <datalist key={kind} id={kind}>{entries.filter((e) => e.active).map((entry) => <option key={entry._id} value={entry.name} />)}</datalist>)}
          <Field label="Tags, separated with commas" value={form.tags.join(',')} set={(value) => field('tags', value.split(','))} />
        </div>
        <Text label="Description" value={form.description} set={(value) => field('description', value)} />
        <Upload multiple disabled={busy || form.images.length >= 6} onUpload={upload} label="Product photos, up to six" />
        <div className="thumbs">{form.images.map((url, index) => <div className="thumb-tools" key={url}>
          <img src={imageUrl(url, 160)} alt={'Product photo ' + (index + 1)} />
          <button type="button" disabled={!index} onClick={() => field('images', [url, ...form.images.filter((item) => item !== url)])}>{index ? 'Make main' : 'Main photo'}</button>
          <button type="button" onClick={() => field('images', form.images.filter((item) => item !== url))}>Remove</button>
        </div>)}</div>
        <details open={form.variants.length > 0}><summary>Variants</summary>
          {form.variants.map((variant, index) => <div key={index} className="formgrid editor-row">
            {Object.entries({ name: 'Option name', sku: 'Variant SKU', price: 'Variant price', stock: 'Variant stock' }).map(([key, label]) =>
              <Field key={key} label={label} required type={key === 'price' || key === 'stock' ? 'number' : 'text'} step={key === 'price' ? '0.01' : undefined}
                value={variant[key]} set={(value) => changeRow('variants', index, { [key]: value })} />)}
            <button type="button" onClick={() => field('variants', form.variants.filter((_, i) => i !== index))}>Remove option</button>
          </div>)}
          <button type="button" onClick={() => field('variants', [...form.variants, { name: '', sku: '', price: '', stock: '' }])}>Add option</button>
        </details>
        <details open={form.specifications.length > 0}><summary>Specifications</summary>
          {form.specifications.map((entry, index) => <div className="formgrid editor-row" key={index}>
            <Field label="Specification" required value={entry.name} set={(value) => changeRow('specifications', index, { name: value })} />
            <Field label="Value" required value={entry.value} set={(value) => changeRow('specifications', index, { value })} />
            <button type="button" onClick={() => field('specifications', form.specifications.filter((_, i) => i !== index))}>Remove specification</button>
          </div>)}
          <button type="button" onClick={() => field('specifications', [...form.specifications, { name: '', value: '' }])}>Add specification</button>
        </details>
        <div className="chips">{Object.entries({ active: 'Published', archived: 'Archived', featured: 'Featured', newArrival: 'New arrival' })
          .map(([key, label]) => <Toggle key={key} label={label} value={form[key]} set={(value) => field(key, value)} />)}</div>
        <div className="chips"><button className="primary" disabled={busy}>Save product</button>{editing && <button type="button" onClick={reset}>Cancel edit</button>}</div>
      </form>
    </section>
    <section className="panel"><div className="section-head"><h2>Product inventory</h2>
      <button onClick={() => downloadCsv('macmarket-products.csv',
        [['Name', 'SKU', 'Category', 'Selling price', 'Stock', 'Status'], ...rows.map((p) => [p.name, p.sku, p.category, p.priceMinor / 100, p.stock, p.active ? 'Published' : p.archived ? 'Archived' : 'Draft'])])}>Export this page</button></div>
      {selected.length > 0 && <button disabled={busy} onClick={() => run(async () => {
        if (!window.confirm('Archive the selected products?')) return;
        try {
          for (const id of selected) await api({ action: 'archive', id });
        } finally { setSelected([]); await refresh(); }
      })}>Archive selected ({selected.length})</button>}
      {rows.map((p) => <div className="inventory" key={p._id}>
        <input type="checkbox" aria-label={'Select ' + p.name} checked={selected.includes(p._id)}
          onChange={(event) => setSelected(event.target.checked ? [...selected, p._id] : selected.filter((id) => id !== p._id))} />
        <div><strong>{p.name}</strong><div>{p.category} · {money(p.priceMinor, config.currency)} · Stock {p.variants?.length ? p.variants.reduce((sum, v) => sum + v.stock, 0) : p.stock}
          {' · '}{p.active ? 'Published' : p.archived ? 'Archived' : 'Draft'}</div></div>
        <div className="chips"><button onClick={() => edit(p)}>Edit</button><button onClick={() => edit(p, true)}>Duplicate</button>
          {!p.archived && <button disabled={busy} onClick={() => run(async () => { await api({ action: 'archive', id: p._id }); await refresh(); }, 'Product archived.')}>Archive</button>}</div>
      </div>)}
      {!rows.length && <p>No products found.</p>}
    </section>
  </>;
}
function Taxonomy({ data, run, refresh, busy }) {
  const [kind, setKind] = useState('categories');
  const [name, setName] = useState('');
  return <section className="panel"><h2>Categories, subcategories and brands</h2>
    <form onSubmit={(e) => {
      e.preventDefault(); run(async () => { await api({ action: 'saveTaxonomy', kind, name }); setName(''); await refresh(); }, 'Collection saved.');
    }}><label>Type<select value={kind} onChange={(e) => setKind(e.target.value)}>
      <option value="categories">Category</option><option value="subcategories">Subcategory</option><option value="brands">Brand</option>
    </select></label><Field label="Name" value={name} set={setName} required /><button className="primary" disabled={busy}>Save</button></form>
    {(data.taxonomy?.[kind] || []).map((row) => <div className="inventory" key={row._id}><strong>{row.name}</strong>
      <button disabled={busy} onClick={() => run(async () => { await api({ action: 'saveTaxonomy', kind, name: row.name, active: !row.active }); await refresh(); })}>
        {row.active ? 'Disable' : 'Enable'}</button></div>)}
  </section>;
}
function Order({ order, currency, run, refresh, busy }) {
  const [notes, setNotes] = useState(order.notes || '');
  const [tracking, setTracking] = useState(order.tracking || '');
  const [paymentStatus, setPayment] = useState(order.paymentStatus || 'Unpaid');
  const [restock, setRestock] = useState(false);
  const update = (status) => run(async () => {
    await api({ action: 'status', id: order._id, status, notes, tracking, paymentStatus, restock }); await refresh();
  }, 'Order updated.');
  return <article className="order" data-order={order._id}>
    <div className="row"><div><strong>{order.reference || order._id}</strong><div>{date(order.createdAt)}</div></div><span>{order.status}</span></div>
    <p>{order.customer.name} · {order.customer.phone}<br />{[order.customer.address, order.customer.city, order.customer.region, order.customer.postalCode, order.customer.country].filter(Boolean).join(', ')}</p>
    {order.items.map((line) => <p key={line.id + ':' + (line.sku || '')}>{line.name} {line.variant} × {line.qty} · {money(line.priceMinor * line.qty, order.currency || currency)}</p>)}
    <strong>{money(order.totalMinor, order.currency || currency)}</strong>
    <details><summary>Manage order</summary>
      <div className="formgrid"><Field label="Tracking number" value={tracking} set={setTracking} />
        <label>Payment status<select value={paymentStatus} onChange={(e) => setPayment(e.target.value)}>
          <option>Unpaid</option><option>Paid</option><option>Refunded</option></select></label></div>
      <Text label="Internal notes" value={notes} set={setNotes} />
      {order.status === 'Delivered' && <Toggle label="Restock returned goods" value={restock} set={setRestock} />}
      <div className="chips"><button disabled={busy} onClick={() => update()}>Save details</button>
        {transitions[order.status]?.map((status) => <button disabled={busy} key={status} onClick={() => update(status)}>{status}</button>)}
        <button onClick={() => { const article = document.querySelector('[data-order="' + order._id + '"]');
          article?.classList.add('print-selected');
          document.documentElement.classList.add('print-order');
          const reset = () => { document.documentElement.classList.remove('print-order'); article?.classList.remove('print-selected'); };
          window.addEventListener('afterprint', reset, { once: true }); window.print(); setTimeout(reset, 1000);
        }}>Print</button>
      </div>
    </details>
  </article>;
}
function Coupons({ data, refresh, run, busy }) {
  const [form, setForm] = useState(blankCoupon);
  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  return <section className="panel"><h2>Discount codes</h2>
    <form onSubmit={(e) => {
      e.preventDefault();
      run(async () => {
        const { value, minimumMinor, usageLimit, ...rest } = form;
        await api({ action: 'saveCoupon', coupon: { ...rest, value: Math.round(Number(value) * (form.type === 'fixed' ? 100 : 1)),
          minimumMinor: Math.round(Number(minimumMinor) * 100), usageLimit: Number(usageLimit) } });
        setForm(blankCoupon); await refresh();
      }, 'Coupon saved.');
    }}><div className="formgrid">
      <Field label="Code" value={form.code} set={(value) => set('code', value)} required />
      <label>Discount type<select value={form.type} onChange={(event) => set('type', event.target.value)}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></label>
      {Object.entries({ value: 'Discount', minimumMinor: 'Minimum subtotal', usageLimit: 'Total uses (0 for unlimited)' }).map(([key, label]) =>
        <Field type="number" step={key === 'usageLimit' || (key === 'value' && form.type === 'percent') ? '1' : '0.01'} min="0" key={key}
          label={label} value={form[key]} set={(value) => set(key, value)} required />)}
      <Field type="date" label="Expires (UTC)" value={form.expires} set={(value) => set('expires', value)} />
      <Field label="Category restriction" value={form.category} set={(value) => set('category', value)} />
      <Field label="Product ID restriction" value={form.productId} set={(value) => set('productId', value)} />
      <Toggle label="First order only" value={form.firstOrder} set={(value) => set('firstOrder', value)} />
      <Toggle label="Enabled" value={form.active} set={(value) => set('active', value)} />
    </div><button className="primary" disabled={busy}>Save coupon</button></form>
    {(data.rows || []).map((row) => <div className="inventory" key={row._id}><strong>{row._id}</strong><span>{row.used || 0} uses · {row.active ? 'Enabled' : 'Disabled'}</span>
      <button onClick={() => setForm({ ...blankCoupon, ...row, code: row._id, minimumMinor: row.minimumMinor / 100,
        value: row.type === 'fixed' ? row.value / 100 : row.value })}>Edit</button></div>)}
  </section>;
}
function Website({ config, tab, run, refresh, busy }) {
  const [form, setForm] = useState(config);
  const [preview, setPreview] = useState(false);
  if (!form) return null;
  const field = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const links = (kind, label) => <details open={form[kind].length > 0}><summary>{label}</summary>
    {form[kind].map((entry, index) => <div className="formgrid" key={index}>
      {['label', 'url'].map((key) => <Field key={key} label={key === 'url' ? 'Destination' : 'Label'} value={entry[key]} required
        set={(value) => field(kind, form[kind].map((item, i) => i === index ? { ...item, [key]: value } : item))} />)}
      <button type="button" onClick={() => field(kind, form[kind].filter((_, i) => i !== index))}>Remove link</button>
    </div>)}
    <button type="button" onClick={() => field(kind, [...form[kind], { label: '', url: '' }])}>Add link</button>
  </details>;
  function changeOrder(index, direction) {
    const copy = [...form.sections]; [copy[index + direction], copy[index]] = [copy[index], copy[index + direction]]; field('sections', copy);
  }
  return <section className="panel"><h2>{tab === 'Delivery' ? 'Delivery and payments' : 'Website content'}</h2>
    <form onSubmit={(event) => {
      event.preventDefault();
      run(async () => { await api({ action: 'saveSettings', config: form }); await refresh(); }, 'Store settings published.');
    }}>
      {tab === 'Delivery' ? <>
        <div className="formgrid">
          <label>Currency<select value={form.currency} onChange={(e) => field('currency', e.target.value)}><option>INR</option><option>AED</option></select></label>
          <Field label="Delivery country code (IN or AE)" value={form.country} set={(value) => field('country', value.toUpperCase())} />
          <Field label="Time zone" value={form.timeZone} set={(value) => field('timeZone', value)} />
          <Field label="Delivery estimate" value={form.deliveryEstimate} set={(value) => field('deliveryEstimate', value)} />
          <Field label="Tax on merchandise (%)" type="number" min="0" step="0.01" value={form.taxBasisPoints / 100}
            set={(value) => field('taxBasisPoints', Math.round(Number(value) * 100))} />
          {Object.entries({ deliveryMinor: 'Flat delivery charge', freeAboveMinor: 'Free delivery threshold (0 disables)', minimumMinor: 'Minimum order subtotal' })
            .map(([key, label]) => <Field key={key} type="number" min="0" step="0.01" label={label} value={form[key] / 100}
              set={(value) => field(key, Math.round(Number(value) * 100))} />)}
        </div>
        <Toggle label="Enable cash on delivery checkout" value={form.cod} set={(value) => field('cod', value)} />
        <Toggle label="Enable collection from store" value={form.pickup} set={(value) => field('pickup', value)} />
        <details open={form.zones.length > 0}><summary>Delivery zones</summary>
          {form.zones.map((zone, index) => {
            const change = (key, value) => field('zones', form.zones.map((entry, i) => i === index ? { ...entry, [key]: value } : entry));
            return <div className="formgrid editor-row" key={index}>
              <Field required label="Country code" value={zone.country} set={(value) => change('country', value.toUpperCase())} />
              <Field label="State or emirate (blank for country-wide)" value={zone.region} set={(value) => change('region', value)} />
              <Field label="Delivery estimate" value={zone.estimate} set={(value) => change('estimate', value)} />
              {Object.entries({ feeMinor: 'Delivery charge', minimumMinor: 'Minimum subtotal', freeAboveMinor: 'Free delivery threshold' })
                .map(([key, label]) => <Field key={key} label={label} type="number" min="0" step="0.01" value={zone[key] / 100}
                  set={(value) => change(key, Math.round(Number(value) * 100))} />)}
              <Toggle label="Cash on delivery" value={zone.cod} set={(value) => change('cod', value)} />
              <button type="button" onClick={() => field('zones', form.zones.filter((_, i) => i !== index))}>Remove zone</button>
            </div>;
          })}
          <button type="button" onClick={() => field('zones', [...form.zones,
            { country: '', region: '', estimate: '', feeMinor: 0, minimumMinor: 0, freeAboveMinor: 0, cod: true }])}>Add delivery zone</button>
        </details>
      </> : <>
        <div className="formgrid">
          {Object.entries({ name: 'Brand name', announcement: 'Announcement', headline: 'Hero headline', intro: 'Hero description', heroButton: 'Hero button label',
            heroLink: 'Hero button destination', whatsapp: 'WhatsApp (country code and digits)', email: 'Email', seoTitle: 'Page SEO title',
            seoDescription: 'Page SEO description', googleVerification: 'Search Console verification token',
          }).map(([key, label]) => <Field key={key} label={label} value={form[key]} set={(value) => field(key, value)} />)}
          {Object.entries({ primary: 'Text colour', accent: 'Brand accent', background: 'Background' }).map(([key, label]) =>
            <Field key={key} type="color" label={label} value={form[key]} set={(value) => field(key, value)} />)}
        </div>
        <div className="formgrid">{Object.entries({ heroImage: 'Desktop banner', mobileHeroImage: 'Mobile banner', logo: 'Logo', favicon: 'Favicon' })
          .map(([key, label]) => <div key={key}>
            <Field label={label + ' URL'} value={form[key]} set={(value) => field(key, value)} />
            <Upload label={'Upload ' + label.toLowerCase()} disabled={busy} onUpload={(files, send) => run(async () => field(key, await send(files[0])))} />
            {form[key] && <img width="100" src={form[key]} alt={label + ' preview'} />}
          </div>)}</div>
        {links('navigation', 'Navigation links')}{links('social', 'Social links')}
        <details><summary>Homepage sections</summary>
          {form.sections.map((section, index) => <div className="formgrid editor-row" key={section.kind}>
            <Field label={section.kind + ' heading'} value={section.title}
              set={(title) => field('sections', form.sections.map((current, i) => i === index ? { ...current, title } : current))} />
            <Toggle label="Show section" value={section.enabled}
              set={(enabled) => field('sections', form.sections.map((current, i) => i === index ? { ...current, enabled } : current))} />
            <button type="button" disabled={!index} onClick={() => changeOrder(index, -1)}>Move up</button>
            <button type="button" disabled={index >= form.sections.length - 1} onClick={() => changeOrder(index, 1)}>Move down</button>
          </div>)}</details>
        {Object.entries({ footer: 'Footer', about: 'About us', privacy: 'Privacy policy', terms: 'Terms and conditions', returns: 'Returns and refunds', delivery: 'Delivery policy' })
          .map(([key, label]) => <Text key={key} label={label} value={form[key]} set={(value) => field(key, value)} />)}
        <button type="button" onClick={() => setPreview(!preview)}>{preview ? 'Hide hero preview' : 'Preview hero'}</button>
        {preview && <div className="hero admin-preview" style={{ '--ink': form.primary, '--accent': form.accent }}>
          <div className="hero-copy"><h2>{form.headline}</h2><p>{form.intro}</p><span className="primary">{form.heroButton}</span></div>
          <div className="hero-art"><img alt="" src={form.heroImage || '/macmarket-hero.webp'} /></div>
        </div>}
      </>}
      <button className="primary" disabled={busy}>Publish settings</button>
    </form>
  </section>;
}

export default function Admin() {
  const [data, setData] = useState({});
  const [signed, setSigned] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState('Dashboard');
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [dates, setDates] = useState({ start: '', end: '' });
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal) => {
    const query = new URLSearchParams({ mode: 'admin', tab: tab === 'Inventory' ? 'Products' : tab,
      page: String(page), q: term, status: tab === 'Inventory' ? 'low' : status, ...dates });
    const response = await fetch('/api/store?' + query, { signal });
    const result = await response.json();
    if (signal?.aborted) return;
    if (response.status === 401) { setSigned(false); setData({}); return; }
    if (!response.ok) throw new Error(result.error);
    setData(result); setSigned(true);
  }, [tab, term, status, page, dates]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      load(controller.signal).catch((error) => { if (!controller.signal.aborted) setMessage(error.message); })
        .finally(() => { if (!controller.signal.aborted) setChecking(false); });
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load]);
  async function run(action, done) {
    setMessage(''); setBusy(true);
    try { await action(); if (done) setMessage(done); }
    catch (error) {
      setMessage(error.message);
      if (error.message === 'Sign in required.') { setSigned(false); setData({}); }
    } finally { setBusy(false); }
  }
  if (checking) return <main className="login"><p role="status">Checking session…</p></main>;
  if (!signed) return <main className="login panel"><Link className="brand" href="/"><span className="brand-mark">M</span>MACMARKET</Link>
    <h1>Store management</h1><form onSubmit={(event) => {
      event.preventDefault(); run(async () => { await api({ action: 'login', password }); setPassword(''); await load(); });
    }}><label>Admin password<input type="password" required autoComplete="current-password" maxLength={200}
      value={password} onChange={(e) => setPassword(e.target.value)} /></label><button className="primary" disabled={busy}>Sign in</button></form>
    {message && <p role="status">{message}</p>}
  </main>;
  const props = { data, run, busy, refresh: load };
  const paid = data.metrics?.orders.find((item) => item._id === 'Delivered');
  const currency = data.config?.currency || 'INR';
  return <main className="admin shell">
    <header className="section-head"><div><Link className="brand" href="/"><span className="brand-mark">M</span>MACMARKET</Link><h1>Store management</h1></div>
      <button onClick={() => run(async () => { await api({ action: 'logout' }); setSigned(false); setData({}); })}>Sign out</button></header>
    <div className="admin-grid"><nav className="admin-tabs" aria-label="Admin sections">
      {tabs.map((section) => <button key={section} aria-current={tab === section ? 'page' : undefined} onClick={() => {
        if (section === tab) return;
        setTab(section); setData({}); setSearch(''); setTerm(''); setStatus(''); setPage(1); setMessage('');
      }}>{section}</button>)}</nav>
      <div className="admin-content">
        {message && <p className="notice" role="status">{message}</p>}
        {['Products', 'Inventory', 'Orders', 'Customers', 'Coupons'].includes(tab) && <form className="admin-search"
          onSubmit={(e) => { e.preventDefault(); setTerm(search); setPage(1); }}>
          <Field label="Search" value={search} set={setSearch} />
          {tab === 'Orders' && <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All orders</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label>}
          <button type="submit">Search</button>
          {term && <button type="button" onClick={() => { setSearch(''); setTerm(''); setPage(1); }}>Clear</button>}
        </form>}
        {['Dashboard', 'Orders'].includes(tab) && <div className="formgrid filters">
          <Field label="From date" type="date" value={dates.start} set={(start) => { setPage(1); setDates({ ...dates, start }); }} />
          <Field label="Through date" type="date" value={dates.end} set={(end) => { setPage(1); setDates({ ...dates, end }); }} />
        </div>}
        {tab === 'Dashboard' && data.metrics && <section className="panel"><h2>Store overview</h2>
          <div className="metrics">{[
            ['Products', data.metrics.products.total || 0], ['Published', data.metrics.products.active || 0],
            ['Drafts', (data.metrics.products.total || 0) - (data.metrics.products.active || 0) - (data.metrics.products.archived || 0)],
            ['Out of stock', data.metrics.products.outOfStock || 0], ['Low stock', data.metrics.products.lowStock || 0],
            ['Orders', data.metrics.orders.reduce((sum, row) => sum + row.count, 0)],
            ['Delivered order value', money(paid?.total || 0, currency)],
            ['Gross profit', paid?.knownCost > 0 && paid.knownCost === paid.count ? money(paid.profit, currency) : 'Unavailable'],
          ].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
          <div className="chips">{data.metrics.orders.map((row) => <span key={row._id}>{row._id} {row.count}</span>)}</div>
          {data.metrics.trend.length > 0 && <div><h3>Delivered order value by order date</h3>
            {[...data.metrics.trend].reverse().map((row) => <div className="chart-row" key={row._id}><span>{row._id}</span>
              <meter min="0" max={Math.max(1, ...data.metrics.trend.map((entry) => entry.value))} value={row.value} aria-label={row._id} />
              <span>{money(row.value, currency)}</span></div>)}</div>}
        </section>}
        {['Products', 'Inventory'].includes(tab) && <ProductEditor key={tab} {...props} />}
        {tab === 'Collections' && <Taxonomy {...props} />}
        {tab === 'Coupons' && <Coupons {...props} />}
        {['Website', 'Delivery'].includes(tab) && data.config && <Website key={tab} config={data.config} tab={tab} {...props} />}
        {tab === 'Orders' && data.rows && <section className="panel"><div className="section-head"><h2>Orders</h2>
          <button onClick={() => downloadCsv('macmarket-orders.csv', [['Reference', 'Status', 'Date', 'Total', 'Currency'],
            ...data.rows.map((row) => [row.reference || row._id, row.status, date(row.createdAt), row.totalMinor / 100, row.currency || currency])])}>Export this page</button></div>
          {data.rows.map((order) => <Order key={order._id} order={order} currency={currency} {...props} />)}{!data.rows.length && <p>No orders found.</p>}</section>}
        {tab === 'Customers' && data.rows && <section className="panel"><h2>Customers</h2>{data.rows.map((row) => <article className="order" key={row._id}>
          <strong>{row.name}</strong><p>{row.phone} {row.email && '· ' + row.email}</p><p>{row.address}</p>
          <p>Completed orders {data.purchases[row._id]?.purchases || 0} · {money(data.purchases[row._id]?.total || 0, currency)}</p>
        </article>)}{!data.rows.length && <p>No customer records.</p>}</section>}
        {tab === 'Media' && data.rows && <section className="panel"><h2>Media library</h2>
          <p>{data.usage?.images || 0} tracked images · {((data.usage?.bytes || 0) / 1000).toFixed(1)} KB of stored source assets</p>
          <Upload multiple disabled={busy} onUpload={(files, send) => run(async () => {
            for (const file of files.slice(0, 10)) await send(file);
            await load();
          }, 'Images uploaded.')} />
          <div className="thumbs">{data.rows.map((row) => <div className="thumb-tools" key={row._id}>
            <img src={imageUrl(row.url, 200)} alt="Store asset" width="100" />
            <button onClick={() => run(async () => navigator.clipboard.writeText(row.url), 'Image URL copied.')}>Copy URL</button>
            <button disabled={busy} onClick={() => run(async () => {
              if (!window.confirm('Permanently delete this unused image?')) return;
              await api({ action: 'removeMedia', id: row._id }); await load();
            })}>Delete unused image</button>
          </div>)}</div>
        </section>}
        <Pager data={data} setPage={setPage} />
      </div>
    </div>
  </main>;
}
