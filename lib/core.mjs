import { z } from 'zod';

const bounded = (max) => z.string().trim().max(max);
const identifier = z.string().regex(/^[a-f0-9]{24}$/);
const amount = z.union([z.string().trim().regex(/^\d{1,8}(\.\d{1,2})?$/), z.number()])
  .transform(Number).pipe(z.number().finite().min(0).max(10_000_000))
  .transform((value) => Math.round(value * 100));
const stockCount = z.union([z.string().trim().regex(/^\d+$/), z.number()])
  .transform(Number).pipe(z.number().int().min(0).max(1_000_000));
const sku = z.string().trim().max(60).regex(/^[A-Za-z0-9._-]*$/).transform((value) => value.toUpperCase());
const optionalAmount = z.union([z.literal('').transform(() => undefined), amount]).optional();
const image = z.url().max(1000).refine((value) => {
  const url = new URL(value);
  return url.origin === 'https://res.cloudinary.com' && !url.username && !url.password;
});
const variant = z.object({
  sku: sku.refine(Boolean), name: bounded(100).min(1), price: amount, stock: stockCount,
});
const productSchema = z.object({
  name: bounded(120).min(1), category: bounded(80).min(1), description: bounded(5000).default(''),
  summary: bounded(300).default(''), brand: bounded(80).default(''), subcategory: bounded(80).default(''),
  sku: sku.default(''), slug: bounded(120).regex(/^[a-z0-9-]*$/).default(''), price: amount,
  originalPrice: optionalAmount, cost: optionalAmount, stock: stockCount, lowStock: stockCount.default(5),
  images: z.array(image).max(6).default([]), tags: z.array(bounded(60)).max(20).default([]),
  specifications: z.array(z.object({ name: bounded(80).min(1), value: bounded(250).min(1) })).max(30).default([]),
  variants: z.array(variant).max(40).default([]), active: z.boolean().default(true),
  featured: z.boolean().default(false), newArrival: z.boolean().default(false),
  seoTitle: bounded(100).default(''), seoDescription: bounded(200).default(''),
});
export const transitions = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Shipped', 'Cancelled'],
  Processing: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery', 'Delivered'],
  'Out for Delivery': ['Delivered'],
  Delivered: ['Returned'],
  Cancelled: [],
  Returned: ['Refunded'],
  Refunded: [],
};
export const statuses = Object.keys(transitions);
export const slugify = (value) => value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export class StoreError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function product(input) {
  const result = productSchema.safeParse(input);
  if (!result.success) throw new StoreError('Invalid product fields: ' + result.error.issues[0].path.join('.'));
  const { price, originalPrice, cost, variants, images, ...fields } = result.data;
  if (originalPrice !== undefined && originalPrice <= price) throw new StoreError('Original price must exceed the selling price.');
  if (new Set(variants.map((entry) => entry.sku)).size !== variants.length || variants.some((entry) => entry.sku === fields.sku)) {
    throw new StoreError('Each variant must have a distinct SKU.');
  }
  return {
    ...fields, priceMinor: price, originalPriceMinor: originalPrice ?? null, costMinor: cost ?? null,
    images: [...new Set(images)], variants: variants.map(({ price: priceMinor, ...entry }) => ({ ...entry, priceMinor })),
  };
}

const basketSchema = z.array(z.object({
  id: identifier, sku: sku.optional(), qty: z.number().int().min(1).max(20),
})).min(1).max(30);

export function basket(items) {
  const result = basketSchema.safeParse(items);
  if (!result.success) throw new StoreError('Invalid basket or item quantities.');
  const grouped = new Map();
  for (const item of result.data) {
    const key = item.id + ':' + (item.sku || '');
    const qty = (grouped.get(key)?.qty ?? 0) + item.qty;
    if (qty > 20) throw new StoreError('Quantity limit exceeded.');
    grouped.set(key, item.sku ? { id: item.id, sku: item.sku, qty } : { id: item.id, qty });
  }
  return [...grouped.values()];
}

const customerSchema = z.object({
  name: bounded(100).min(2), phone: bounded(25).regex(/^[+0-9 ()-]{7,25}$/)
    .refine((phone) => phone.replace(/\D/g, '').length >= 7),
  address: bounded(800).default(''), city: bounded(100).default(''), region: bounded(100).default(''),
  postalCode: bounded(20).default(''), country: bounded(2).toUpperCase().default(''),
  email: z.union([z.literal(''), z.email().max(150)]).default(''), instructions: bounded(300).default(''),
});
export function customer(input, method = 'delivery') {
  const result = customerSchema.safeParse(input);
  if (!result.success || (method === 'delivery' && result.data.address.length < 10)) throw new StoreError('Enter valid customer and delivery details.');
  return result.data;
}

const path = bounded(500).refine((v) => !v || (/^\/(?!\/)/.test(v) && !v.includes('\\')) || /^#[a-z][a-z\d-]*$/i.test(v)
  || /^https:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(v));
const mediaUrl = z.union([z.literal(''), image]);
const section = z.object({
  kind: z.enum(['categories', 'featured', 'new', 'offers', 'bestsellers', 'catalogue']),
  title: bounded(100), enabled: z.boolean(),
});
export const defaultSettings = {
  name: 'MACMARKET', announcement: '', headline: 'Good finds. Better everyday.', intro: '',
  heroButton: 'Shop the collection', heroLink: '#collections', heroImage: '', mobileHeroImage: '',
  logo: '', favicon: '', primary: '#172321', accent: '#276653', background: '#FAFAF7',
  currency: 'INR', country: '', timeZone: 'UTC', cod: false, deliveryMinor: 0, freeAboveMinor: 0, minimumMinor: 0,
  deliveryEstimate: '', pickup: false, zones: [], taxBasisPoints: 0, whatsapp: '', email: '', footer: '', social: [],
  seoTitle: '', seoDescription: '', googleVerification: '', navigation: [],
  about: '', privacy: '', terms: '', returns: '', delivery: '',
  sections: [
    { kind: 'categories', title: 'Shop by category', enabled: true },
    { kind: 'featured', title: 'Featured products', enabled: true },
    { kind: 'new', title: 'New arrivals', enabled: true },
    { kind: 'offers', title: 'Offers', enabled: true },
    { kind: 'bestsellers', title: 'Best sellers', enabled: true },
    { kind: 'catalogue', title: 'Browse the store', enabled: true },
  ],
};
const link = z.object({ label: bounded(50).min(1), url: path.refine(Boolean) });
const color = z.string().regex(/^#[a-f0-9]{6}$/i);
const zoneSchema = z.object({
  country: z.string().regex(/^[A-Z]{2}$/), region: bounded(100),
  feeMinor: z.number().int().min(0).max(1_000_000), minimumMinor: z.number().int().min(0).max(100_000_000),
  freeAboveMinor: z.number().int().min(0).max(100_000_000), estimate: bounded(120), cod: z.boolean(),
});
const settingsSchema = z.object({
  name: bounded(60).min(1), announcement: bounded(150), headline: bounded(110).min(1), intro: bounded(280),
  heroButton: bounded(45), heroLink: path, heroImage: mediaUrl, mobileHeroImage: mediaUrl, logo: mediaUrl, favicon: mediaUrl,
  primary: color, accent: color, background: color, currency: z.enum(['INR', 'AED']),
  country: bounded(2).regex(/^([A-Z]{2})?$/), timeZone: bounded(60).refine((zone) => {
    try { new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch { return false; }
  }), cod: z.boolean(), deliveryMinor: z.number().int().min(0).max(1_000_000),
  freeAboveMinor: z.number().int().min(0).max(100_000_000), minimumMinor: z.number().int().min(0).max(100_000_000),
  deliveryEstimate: bounded(120), pickup: z.boolean(), zones: z.array(zoneSchema).max(30),
  taxBasisPoints: z.number().int().min(0).max(10000), whatsapp: bounded(15).regex(/^\d*$/),
  email: z.union([z.literal(''), z.email().max(150)]), footer: bounded(500), social: z.array(link).max(12),
  navigation: z.array(link).max(12), seoTitle: bounded(100), seoDescription: bounded(200),
  googleVerification: bounded(150), about: bounded(10000), privacy: bounded(10000), terms: bounded(10000),
  returns: bounded(10000), delivery: bounded(10000),
  sections: z.array(section).max(6).refine((v) => new Set(v.map((s) => s.kind)).size === v.length),
});
export function storeSettings(input) {
  const result = settingsSchema.safeParse(input);
  if (!result.success) throw new StoreError('Invalid store settings: ' + result.error.issues[0].path.join('.'));
  return result.data;
}

const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/),
  type: z.enum(['percent', 'fixed']), value: z.number().int().min(1).max(100_000_000),
  minimumMinor: z.number().int().min(0).max(100_000_000), usageLimit: z.number().int().min(0).max(1_000_000),
  category: bounded(80).default(''), productId: z.union([identifier, z.literal('')]).default(''),
  firstOrder: z.boolean().default(false), active: z.boolean(), expires: z.union([z.literal(''), z.iso.date()]).default(''),
}).refine((data) => data.type !== 'percent' || data.value <= 100, { path: ['value'] });
export function coupon(input) {
  const result = couponSchema.safeParse(input);
  if (!result.success) throw new StoreError('Invalid coupon fields: ' + result.error.issues[0].path.join('.'));
  return result.data;
}
export function discountFor(promotion, lines, subtotal, now = new Date()) {
  if (!promotion?.active || (promotion.expires && now.toISOString().slice(0, 10) > promotion.expires)
      || (promotion.usageLimit && promotion.used >= promotion.usageLimit) || subtotal < promotion.minimumMinor) {
    throw new StoreError('This coupon is unavailable for the order.');
  }
  const eligible = lines.filter((line) => (!promotion.category || line.category === promotion.category)
    && (!promotion.productId || line.id === promotion.productId));
  const applicable = eligible.reduce((total, line) => total + line.priceMinor * line.qty, 0);
  if (!applicable) throw new StoreError('This coupon does not apply to the items in your bag.');
  return promotion.type === 'percent' ? Math.floor(applicable * promotion.value / 100) : Math.min(applicable, promotion.value);
}

export function deliveryFor(config, method, location, subtotal) {
  if (!config.cod) throw new StoreError('Checkout is currently unavailable.', 409);
  if (method === 'pickup') {
    if (!config.pickup) throw new StoreError('Store pickup is unavailable.');
    if (subtotal < config.minimumMinor) throw new StoreError('Your bag is below the minimum order value.');
    return { delivery: 0, estimate: '' };
  }
  const country = typeof location?.country === 'string' ? location.country.toUpperCase().trim() : '';
  const region = typeof location?.region === 'string' ? location.region.toLowerCase().trim() : '';
  const zone = config.zones.find((entry) => entry.country === country && entry.region && entry.region.toLowerCase() === region)
    || config.zones.find((entry) => entry.country === country && !entry.region);
  if ((config.zones.length && !zone) || (!zone && config.country && country !== config.country)) {
    throw new StoreError('We do not currently deliver to this location.');
  }
  if (zone && !zone.cod) throw new StoreError('Cash on delivery is unavailable at this location.');
  const minimum = zone?.minimumMinor ?? config.minimumMinor;
  if (subtotal < minimum) throw new StoreError('Your bag is below the minimum order value.');
  const threshold = zone?.freeAboveMinor ?? config.freeAboveMinor;
  return { delivery: threshold && subtotal >= threshold ? 0 : zone?.feeMinor ?? config.deliveryMinor,
    estimate: zone?.estimate || config.deliveryEstimate };
}
