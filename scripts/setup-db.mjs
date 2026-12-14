import { loadEnvFile } from 'node:process';
import { MongoClient } from 'mongodb';

try { loadEnvFile('.env.local'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before running database setup.');
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 6000 });
try {
  await client.connect();
  const d = client.db(process.env.MONGODB_DB || 'macmarket');
  await d.collection('products').createIndexes([
    { key: { slug: 1 }, name: 'unique_slug', unique: true, partialFilterExpression: { slug: { $type: 'string' } } },
    { key: { name: 'text', brand: 'text', category: 'text', description: 'text', tags: 'text' }, name: 'catalogue_text',
      weights: { name: 8, brand: 4, category: 3, tags: 3, description: 1 } },
    { key: { active: 1, featured: -1, createdAt: -1, _id: -1 }, name: 'public_catalogue' },
    { key: { active: 1, category: 1, priceMinor: 1 }, name: 'category_price' },
    { key: { active: 1, sold: -1, _id: -1 }, name: 'best_sellers' },
    { key: { sku: 1 }, name: 'main_sku' }, { key: { 'variants.sku': 1 }, name: 'variant_sku' },
  ]);
  await d.collection('orders').createIndexes([
    { key: { checkoutKey: 1 }, name: 'checkout_idempotency', unique: true, sparse: true },
    { key: { createdAt: -1 }, name: 'order_date' }, { key: { phoneKey: 1, status: 1 }, name: 'customer_orders' },
    { key: { status: 1, createdAt: -1 }, name: 'order_status_date' },
  ]);
  await d.collection('rateLimits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'rate_expiry' });
  await d.collection('media').createIndexes([
    { key: { url: 1 }, name: 'media_url' }, { key: { hash: 1, state: 1 }, name: 'media_dedup' },
  ]);
  await d.collection('customers').createIndex({ updatedAt: -1 }, { name: 'customer_recent' });
  await d.collection('auditLogs').createIndex({ createdAt: -1 }, { name: 'audit_recent' });
  await d.collection('inventoryTransactions').createIndex({ orderId: 1 }, { name: 'inventory_order' });
  for (const name of ['productSkus', 'couponCustomers', 'websiteSettings', 'administrators', 'coupons']) {
    try { await d.createCollection(name); } catch (error) { if (error.code !== 48) throw error; }
  }
  console.log('Macmarket collections and indexes are ready.');
} finally { await client.close(); }
