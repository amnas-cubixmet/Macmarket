import { ObjectId } from 'mongodb';
import { coupon, product, slugify, StoreError, storeSettings } from './core.mjs';
import { escapeRegex, objectId, settings } from './catalog';

const managedTypes = { categories: 'categories', brands: 'brands', subcategories: 'subcategories' };
const mediaSettings = ['heroImage', 'mobileHeroImage', 'logo', 'favicon'];
const pageSize = 30;
export async function adminData(d, search) {
  const tab = search.get('tab') || 'Products';
  const page = Math.min(1000, Math.max(1, Number.parseInt(search.get('page'), 10) || 1));
  const name = escapeRegex((search.get('q') || '').trim().slice(0, 80));
  const find = (field) => name ? { [field]: { $regex: name, $options: 'i' } } : {};
  const start = new Date(search.get('start') || '');
  const end = new Date(search.get('end') || '');
  const orderDates = {};
  if (Number.isFinite(start.getTime())) orderDates.$gte = start;
  if (Number.isFinite(end.getTime())) orderDates.$lt = new Date(end.getTime() + 86400000);
  const dateFilter = Object.keys(orderDates).length ? { createdAt: orderDates } : {};
  const metrics = async () => {
    const [productTotals, orderTotals, trend] = await Promise.all([
      d.collection('products').aggregate([{ $group: { _id: null, total: { $sum: 1 },
        active: { $sum: { $cond: [{ $and: ['$active', { $ne: ['$archived', true] }] }, 1, 0] } },
        archived: { $sum: { $cond: [{ $eq: ['$archived', true] }, 1, 0] } },
        outOfStock: { $sum: { $cond: [{ $lte: [stockExpression, 0] }, 1, 0] } },
        lowStock: { $sum: { $cond: [{ $and: [{ $gt: [stockExpression, 0] }, { $lte: [stockExpression, { $ifNull: ['$lowStock', 5] }] }] }, 1, 0] } },
      } }]).toArray(),
      d.collection('orders').aggregate([{ $match: dateFilter }, { $group: { _id: '$status', count: { $sum: 1 },
        total: { $sum: '$totalMinor' }, profit: { $sum: { $subtract: [
          '$totalMinor', { $sum: { $map: { input: '$items', in: { $multiply: ['$$this.qty', { $ifNull: ['$$this.costMinor', 0] }] } } } },
        ] } }, knownCost: { $sum: { $cond: [{ $allElementsTrue: [{ $map: { input: '$items', in: { $ne: [{ $ifNull: ['$$this.costMinor', null] }, null] } } }] }, 1, 0] } },
      } }]).toArray(),
      d.collection('orders').aggregate([{ $match: { ...dateFilter, status: 'Delivered' } }, { $group: {
        _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } }, value: { $sum: '$totalMinor' },
      } }, { $sort: { _id: -1 } }, { $limit: 14 }]).toArray(),
    ]);
    return { products: productTotals[0] || {}, orders: orderTotals, trend };
  };
  const readPage = async (collection, filter, sort = { createdAt: -1 }) => {
    const coll = d.collection(collection);
    const [rows, total] = await Promise.all([
      coll.find(filter).sort(sort).skip((page - 1) * pageSize).limit(pageSize).toArray(),
      coll.countDocuments(filter),
    ]);
    return { rows, page, pages: Math.max(1, Math.ceil(total / pageSize)) };
  };
  if (tab === 'Dashboard') return { metrics: await metrics(), config: await settings(d) };
  if (tab === 'Orders') {
    const filters = name ? { $or: ['reference', 'customer.name', 'customer.phone'].map(find) } : {};
    const status = search.get('status');
    if (status) filters.status = status;
    return { ...await readPage('orders', { ...filters, ...dateFilter }), config: await settings(d) };
  }
  if (tab === 'Customers') {
    const result = await readPage('customers', name ? { $or: ['name', 'phone'].map(find) } : {}, { updatedAt: -1 });
    const total = await d.collection('orders').aggregate([
      { $match: { phoneKey: { $in: result.rows.map((row) => row._id) }, status: 'Delivered' } },
      { $group: { _id: '$phoneKey', purchases: { $sum: 1 }, total: { $sum: '$totalMinor' } } },
    ]).toArray();
    return { ...result, purchases: Object.fromEntries(total.map((row) => [row._id, row])), config: await settings(d) };
  }
  if (tab === 'Coupons') return readPage('coupons', find('_id'), { _id: 1 });
  if (tab === 'Media') {
    const result = await readPage('media', { state: 'ready' });
    const [usage] = await d.collection('media').aggregate([
      { $match: { state: 'ready' } }, { $group: { _id: null, images: { $sum: 1 }, bytes: { $sum: '$bytes' } } },
    ]).toArray();
    return { ...result, usage };
  }
  if (tab === 'Website' || tab === 'Delivery') return { config: await settings(d) };
  const tax = await Promise.all(Object.keys(managedTypes).map(async (type) => [
    type, await d.collection(type).find({}).sort({ name: 1 }).limit(200).toArray(),
  ]));
  const filter = find('name');
  if (search.get('status') === 'low') filter.$expr = { $lte: [stockExpression, { $ifNull: ['$lowStock', 5] }] };
  return { ...await readPage('products', filter), taxonomy: Object.fromEntries(tax), config: await settings(d) };
}

const stockExpression = { $cond: [
  { $gt: [{ $size: { $ifNull: ['$variants', []] } }, 0] }, { $sum: '$variants.stock' }, '$stock',
] };

export async function retainMedia(d, urls, session) {
  const collection = d.collection('media');
  for (const url of new Set(urls.filter(Boolean))) {
    const media = await collection.findOne({ url }, { session });
    if (!media) continue;
    if (media.state !== 'ready') throw new StoreError('A selected image is no longer available.', 409);
    await collection.updateOne({ _id: media._id }, { $inc: { writes: 1 } }, { session });
  }
}

export async function saveProduct(client, d, input) {
  const data = product(input.product);
  const id = input.id ? objectId(input.id) : new ObjectId();
  const collection = d.collection('products');
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const current = input.id ? await collection.findOne({ _id: id }, { session }) : null;
      if (input.id && !current) throw new StoreError('Product not found.', 404);
      if (current) {
        const revision = (current.updatedAt || current.createdAt)?.toISOString();
        if (input.revision !== revision) throw new StoreError('The product changed. Reload it before saving.', 409);
      }
      const incoming = new Set(data.variants.map((v) => v.sku));
      const removed = (current?.variants || []).map((v) => v.sku).filter((sku) => !incoming.has(sku));
      if (removed.length && await d.collection('orders').findOne({
        status: { $nin: ['Cancelled', 'Returned', 'Refunded'] },
        items: { $elemMatch: { id: String(id), sku: { $in: removed } } },
      }, { session })) throw new StoreError('A variant with an existing order must retain its SKU.');
      const keys = [data.sku, ...incoming].filter(Boolean);
      if (keys.length && await collection.findOne({ _id: { $ne: id }, $or: [{ sku: { $in: keys } }, { 'variants.sku': { $in: keys } }] }, { session })) {
        throw new StoreError('A product or variant already uses that SKU.', 409);
      }
      await retainMedia(d, data.images, session);
      const updatedAt = new Date();
      const slug = data.slug || current?.slug || (slugify(data.name).slice(0, 95) || 'product') + '-' + String(id).slice(-8);
      const archived = input.product.archived === true;
      const previousSku = current?.skuKeys || [current?.sku, ...(current?.variants || []).map((v) => v.sku)].filter(Boolean);
      for (const key of previousSku.filter((key) => !keys.includes(key))) {
        await d.collection('productSkus').deleteOne({ _id: key, productId: id }, { session });
      }
      for (const key of keys) {
        await d.collection('productSkus').updateOne({ _id: key, productId: id }, { $setOnInsert: { productId: id } }, { session, upsert: true });
      }
      await collection.updateOne({ _id: id }, { $set: { ...data, skuKeys: keys, slug, updatedAt, archived, active: !archived && data.active },
        $setOnInsert: { createdAt: updatedAt } }, { session, upsert: !current });
      await d.collection('auditLogs').insertOne({ action: 'product.save', target: id, createdAt: updatedAt }, { session });
    });
  } finally { await session.endSession(); }
}

export async function saveSettings(client, d, input) {
  const data = storeSettings(input.config);
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const previous = await settings(d, session);
      if (previous.currency !== data.currency && (await d.collection('products').findOne({}, { session })
        || await d.collection('orders').findOne({}, { session }))) {
        throw new StoreError('Changing currency requires migrating existing prices and orders.', 409);
      }
      await retainMedia(d, mediaSettings.map((key) => data[key]), session);
      await d.collection('websiteSettings').updateOne({ _id: 'main' }, { $set: data }, { upsert: true, session });
      await d.collection('auditLogs').insertOne({ action: 'website.update', createdAt: new Date() }, { session });
    });
  } finally { await session.endSession(); }
}

export async function saveTaxonomy(d, input) {
  if (!Object.hasOwn(managedTypes, input.kind) || typeof input.name !== 'string') throw new StoreError('Invalid collection type.');
  const name = input.name.trim().slice(0, 80);
  if (!name) throw new StoreError('Enter a name.');
  const collection = d.collection(managedTypes[input.kind]);
  const id = slugify(name) || name.toLowerCase();
  await collection.updateOne({ _id: id }, { $set: {
    name, active: input.active !== false, updatedAt: new Date(),
  } }, { upsert: true });
}

export async function saveCoupon(d, input) {
  const { code, ...data } = coupon(input.coupon);
  await d.collection('coupons').updateOne({ _id: code }, { $set: data,
    $setOnInsert: { used: 0, createdAt: new Date() } }, { upsert: true });
}
