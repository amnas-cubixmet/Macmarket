import { ObjectId } from 'mongodb';
import { db } from './server';
import { defaultSettings, StoreError } from './core.mjs';

export const catalogueSize = 24;
export const publicFilter = { active: true, archived: { $ne: true } };
const publicProduct = {
  name: 1, slug: 1, category: 1, subcategory: 1, brand: 1, description: 1, summary: 1,
  priceMinor: 1, originalPriceMinor: 1, images: 1, featured: 1, newArrival: 1, specifications: 1,
  seoTitle: 1, seoDescription: 1, updatedAt: 1, createdAt: 1,
};
const availability = (path) => ({ $min: [20, { $max: [0, { $ifNull: [path, 0] }] }] });
const publicShape = {
  ...publicProduct,
  stock: availability('$stock'),
  variants: {
    $map: {
      input: { $ifNull: ['$variants', []] },
      as: 'item',
      in: { sku: '$$item.sku', name: '$$item.name', priceMinor: '$$item.priceMinor', stock: availability('$$item.stock') },
    },
  },
};
export function objectId(value) {
  if (typeof value !== 'string' || !/^[a-f0-9]{24}$/i.test(value)) throw new StoreError('Invalid record ID.');
  return new ObjectId(value);
}
export const escapeRegex = (input) => input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function currencyDefault() {
  return process.env.NEXT_PUBLIC_STORE_CURRENCY === 'AED' ? 'AED' : 'INR';
}
export async function settings(d, session) {
  if (!d) ({ d } = await db());
  const item = await d.collection('websiteSettings').findOne({ _id: 'main' }, { session, projection: { _id: 0 } });
  const saved = item || {};
  return { ...defaultSettings, currency: currencyDefault(), ...saved };
}
export function asPublic(doc) {
  return { ...doc, _id: String(doc._id), slug: doc.slug || String(doc._id) };
}
export async function publicProducts(d, query = {}) {
  const filter = { ...publicFilter };
  for (const field of ['category', 'subcategory', 'brand']) {
    if (typeof query[field] === 'string' && query[field].length <= 80 && query[field]) filter[field] = query[field];
  }
  const term = String(query.q || '').trim().slice(0, 80);
  if (term) filter.$text = { $search: term };
  const min = Number(query.min), max = Number(query.max);
  if (query.min && Number.isFinite(min) && min >= 0) filter.priceMinor = { $gte: Math.round(min * 100) };
  if (query.max && Number.isFinite(max) && max >= 0) filter.priceMinor = { ...filter.priceMinor, $lte: Math.round(max * 100) };
  if (query.available === '1') filter.$or = [{ 'variants.stock': { $gt: 0 } }, { 'variants.0': { $exists: false }, stock: { $gt: 0 } }];
  if (query.variant) filter['variants.name'] = { $regex: escapeRegex(String(query.variant).slice(0, 80)), $options: 'i' };
  if (query.section === 'featured') filter.featured = true;
  if (query.section === 'new') filter.newArrival = true;
  if (query.section === 'offers' || query.offer === '1') {
    filter.originalPriceMinor = { $gt: 0 };
    filter.$expr = { $gt: ['$originalPriceMinor', '$priceMinor'] };
  }
  if (query.section === 'bestsellers') filter.sold = { $gt: 0 };
  const sorts = {
    low: { priceMinor: 1, _id: 1 }, high: { priceMinor: -1, _id: -1 },
    newest: { createdAt: -1, _id: -1 }, best: { sold: -1, _id: -1 },
    featured: { featured: -1, createdAt: -1, _id: -1 },
  };
  const page = Math.min(1000, Math.max(1, Math.trunc(Number(query.page)) || 1));
  const size = query.section ? 8 : catalogueSize;
  const requestedSort = query.section === 'bestsellers' ? 'best' : query.sort;
  const sort = Object.hasOwn(sorts, requestedSort) ? sorts[requestedSort] : sorts.featured;
  const collection = d.collection('products');
  const [docs, total] = await Promise.all([
    collection.aggregate([
      { $match: filter }, { $sort: sort }, { $skip: (page - 1) * size }, { $limit: size }, { $project: publicShape },
    ]).toArray(),
    collection.countDocuments(filter),
  ]);
  return { products: docs.map(asPublic), total, page, pages: Math.max(1, Math.ceil(total / size)) };
}
export async function taxonomy(d) {
  const collection = d.collection('products');
  const [categories, brands, subcategories, managed] = await Promise.all([
    collection.distinct('category', publicFilter), collection.distinct('brand', publicFilter),
    collection.distinct('subcategory', publicFilter), d.collection('categories').find({ active: true }).limit(200).toArray(),
  ]);
  return { categories: categories.filter(Boolean).sort(), brands: brands.filter(Boolean).sort(),
    subcategories: subcategories.filter(Boolean).sort(), managed };
}
export async function publicBySlug(d, slug) {
  const keys = [{ slug }];
  if (/^[a-f0-9]{24}$/i.test(slug)) keys.push({ _id: new ObjectId(slug) });
  const [doc] = await d.collection('products').aggregate([
    { $match: { ...publicFilter, $or: keys } }, { $limit: 1 }, { $project: publicShape },
  ]).toArray();
  return doc ? asPublic(doc) : null;
}
export async function publicByIds(d, ids) {
  const filtered = ids.filter((value) => /^[a-f0-9]{24}$/i.test(value)).slice(0, 30);
  if (!filtered.length) return [];
  const docs = await d.collection('products').aggregate([
    { $match: { ...publicFilter, _id: { $in: filtered.map(objectId) } } }, { $project: publicShape },
  ]).toArray();
  return docs.map(asPublic);
}
