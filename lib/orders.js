import { ObjectId } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { basket, customer, deliveryFor, discountFor, StoreError, transitions } from './core.mjs';
import { objectId, publicFilter, settings } from './catalog';

function checkoutIdentity(input) {
  if (typeof input.key !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.key)) {
    throw new StoreError('Missing checkout reference. Reopen checkout and try again.');
  }
  return createHash('sha256').update(input.key).digest('hex');
}

async function stockChange(d, session, line, direction, orderId) {
  const selector = { _id: objectId(line.id) };
  const field = line.sku ? 'variants.$.stock' : 'stock';
  if (line.sku) selector.variants = { $elemMatch: { sku: line.sku, ...(direction < 0 && { stock: { $gte: line.qty } }) } };
  else if (direction < 0) selector.stock = { $gte: line.qty };
  const result = await d.collection('products').updateOne(selector, { $inc: { [field]: line.qty * direction }, $set: { updatedAt: new Date() } }, { session });
  if (!result.matchedCount) throw new StoreError(direction < 0 ? 'An item is unavailable or out of stock.' : 'The original stock record needs review.', 409);
  await d.collection('inventoryTransactions').insertOne({
    productId: selector._id, sku: line.sku || '', change: line.qty * direction, orderId, createdAt: new Date(),
  }, { session });
}

export async function orderQuote(d, input, session, checkout = false) {
  const items = basket(input.items);
  const config = await settings(d, session);
  const method = input.method === 'pickup' ? 'pickup' : 'delivery';
  const person = checkout ? customer(input.customer, method) : null;
  const ids = [...new Set(items.map((item) => item.id))];
  const docs = await d.collection('products').find({ ...publicFilter, _id: { $in: ids.map(objectId) } }, { session }).toArray();
  const byId = new Map(docs.map((doc) => [String(doc._id), doc]));
  const lines = items.map((item) => {
    const p = byId.get(item.id);
    const selected = item.sku ? p?.variants?.find((v) => v.sku === item.sku) : p;
    if (!p || !selected || (!item.sku && p.variants?.length) || selected.stock < item.qty) {
      throw new StoreError('An item is unavailable or out of stock.', 409);
    }
    return { ...item, name: p.name, category: p.category, variant: item.sku ? selected.name : '',
      priceMinor: selected.priceMinor, costMinor: p.costMinor ?? null };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.priceMinor * line.qty, 0);
  const location = person || input.location || { country: config.country };
  const { delivery, estimate } = deliveryFor(config, method, location, subtotal);
  let discount = 0;
  let promotion;
  if (input.coupon) {
    const code = typeof input.coupon === 'string' && /^[a-z0-9_-]{3,30}$/i.test(input.coupon) ? input.coupon.toUpperCase() : '';
    promotion = await d.collection('coupons').findOne({ _id: code }, { session });
    discount = discountFor(promotion, lines, subtotal);
    if (checkout && promotion.firstOrder) {
      const phone = person.phone.replace(/\D/g, '');
      const prior = await d.collection('orders').findOne({ phoneKey: phone, status: { $nin: ['Cancelled', 'Refunded'] } }, { session });
      if (prior) throw new StoreError('This coupon is available on the first order only.');
      await d.collection('couponCustomers').insertOne({ _id: code + ':' + phone }, { session });
    }
  }
  const tax = Math.round((subtotal - discount) * config.taxBasisPoints / 10000);
  return { lines, subtotal, discount, delivery, estimate, tax, totalMinor: subtotal - discount + delivery + tax,
    currency: config.currency, promotion, method, person };
}

export async function placeOrder(client, d, input) {
  const checkoutKey = checkoutIdentity(input);
  const existing = () => d.collection('orders').findOne({ checkoutKey }, { projection: { reference: 1 } });
  const previous = await existing();
  if (previous) return previous.reference || String(previous._id);

  const session = client.startSession();
  const id = new ObjectId(checkoutKey.slice(0, 24));
  const reference = 'MM-' + randomUUID().replaceAll('-', '').slice(0, 14).toUpperCase();
  try {
    await session.withTransaction(async () => {
      const quote = await orderQuote(d, input, session, true);
      if (input.expectedMinor !== quote.totalMinor || input.currency !== quote.currency) {
        throw new StoreError('Your order total changed. Review the updated total and try again.', 409);
      }
      for (const line of quote.lines) await stockChange(d, session, line, -1, id);
      if (quote.promotion) await d.collection('coupons').updateOne({ _id: quote.promotion._id }, { $inc: { used: 1 } }, { session });
      const phoneKey = quote.person.phone.replace(/\D/g, '');
      await d.collection('customers').updateOne({ _id: phoneKey }, {
        $set: { ...quote.person, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() },
      }, { upsert: true, session });
      await d.collection('orders').insertOne({
        _id: id, reference, checkoutKey, customer: quote.person, phoneKey, items: quote.lines,
        subtotal: quote.subtotal, delivery: quote.delivery, discount: quote.discount, tax: quote.tax, totalMinor: quote.totalMinor,
        currency: quote.currency, coupon: quote.promotion?._id || '', method: quote.method,
        status: 'Pending', payment: 'Cash on delivery', paymentStatus: 'Unpaid', createdAt: new Date(),
      }, { session });
    });
  } catch (error) {
    const duplicate = await existing();
    if (duplicate) return duplicate.reference || String(duplicate._id);
    if (error.code === 11000 && input.coupon) throw new StoreError('This coupon is available on the first order only.', 409);
    throw error;
  } finally { await session.endSession(); }
  return reference;
}

export async function updateOrder(client, d, input) {
  const id = objectId(input.id);
  const changes = {};
  for (const [key, max] of [['notes', 2000], ['tracking', 120]]) {
    if (typeof input[key] === 'string' && input[key].length <= max) changes[key] = input[key].trim();
  }
  if (['Unpaid', 'Paid', 'Refunded'].includes(input.paymentStatus)) changes.paymentStatus = input.paymentStatus;
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const order = await d.collection('orders').findOne({ _id: id }, { session });
      if (!order) throw new StoreError('Order not found.', 404);
      const next = input.status || order.status;
      if (next !== order.status && !transitions[order.status]?.includes(next)) {
        throw new StoreError('Invalid order status transition.', 409);
      }
      if (next !== order.status) {
        for (const line of order.items) {
          if (next === 'Cancelled' || (next === 'Returned' && input.restock === true)) await stockChange(d, session, line, 1, id);
          if (next === 'Delivered' || next === 'Returned') {
            await d.collection('products').updateOne({ _id: objectId(line.id) }, { $inc: { sold: next === 'Delivered' ? line.qty : -line.qty } }, { session });
          }
        }
        await d.collection('auditLogs').insertOne({ action: 'order.status', target: id, old: order.status, value: next, createdAt: new Date() }, { session });
      }
      await d.collection('orders').updateOne({ _id: id }, { $set: { ...changes, status: next, updatedAt: new Date() } }, { session });
    });
  } finally { await session.endSession(); }
}
