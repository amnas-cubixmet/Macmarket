import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient, BSON } from 'mongodb';

const site = process.env.MACMARKET_API_TEST_URL;
const testUri = process.env.MONGODB_URI;
const database = process.env.MONGODB_DB;
if (!site || !testUri || !database || !/^(macmarket_ci|macmarket_test)(_|$)/.test(database)) {
  throw new Error('Use a disposable macmarket_ci or macmarket_test database and set MACMARKET_API_TEST_URL.');
}
let cookie = '';
async function request(path, { body, admin, headers = {} } = {}) {
  const response = await fetch(site + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(body && { 'Content-Type': 'application/json', Origin: site }),
      ...(admin && { Cookie: cookie }), ...headers },
    ...(body && { body: JSON.stringify(body) }),
  });
  return { status: response.status, headers: response.headers, data: await response.json() };
}
const store = (action, params = {}, admin = false, headers) =>
  request('/api/store', { body: { action, ...params }, admin, headers });

test('real MongoDB storefront, administration, checkout and inventory', async (t) => {
  const client = new MongoClient(testUri);
  await client.connect();
  const d = client.db(database);
  try {
    await t.test('private APIs, cross-origin mutations and invalid login', async () => {
      assert.equal((await request('/api/store?mode=admin')).status, 401);
      assert.equal((await store('saveProduct')).status, 401);
      assert.equal((await store('login', {}, false, { Origin: 'https://example.org' })).status, 403);
      assert.equal((await store('login', { password: 'bad password' })).status, 401);
      const login = await store('login', { password: process.env.ADMIN_PASSWORD });
      assert.equal(login.status, 200, JSON.stringify(login.data));
      const set = login.headers.get('set-cookie');
      for (const flag of ['HttpOnly', 'SameSite=strict', 'Secure']) assert.match(set, new RegExp(flag, 'i'));
      cookie = set.split(';')[0];
      assert.equal((await request('/api/store?mode=admin', { headers: { Cookie: 'macmarket_admin=1.invalid.invalid' } })).status, 401);
      assert.equal((await store('saveProduct', { product: { name: 'Missing required fields' } }, true)).status, 400);
    });

    const suffix = randomUUID().slice(0, 8);
    const product = {
      name: 'Ceramic planter ' + suffix, category: 'Home', sku: 'PLANT-' + suffix, slug: 'planter-' + suffix,
      description: 'Test catalogue fixture', price: 250, cost: 120, stock: 8, featured: true, active: true,
      variants: [{ sku: 'MINT-' + suffix, name: 'Mint', price: 260, stock: 2 }],
    };
    let p;
    await t.test('catalogue editing, indexed search and sanitized public views', async () => {
      assert.equal((await store('saveTaxonomy', { kind: 'categories', name: 'Home' }, true)).status, 200);
      const saved = await store('saveProduct', { product }, true);
      assert.equal(saved.status, 200, JSON.stringify(saved.data));
      const admin = await request('/api/store?mode=admin&tab=Products&q=' + suffix, { admin: true });
      assert.equal(admin.status, 200, JSON.stringify(admin.data));
      p = admin.data.rows[0];
      assert.equal(p.costMinor, 12000);
      assert.equal((await store('saveProduct', { product }, true)).status, 409);
      const update = await store('saveProduct', { id: p._id, revision: p.updatedAt,
        product: { ...product, description: 'Updated details', specifications: [{ name: 'Material', value: 'Ceramic' }] },
      }, true);
      assert.equal(update.status, 200, JSON.stringify(update.data));
      assert.equal((await store('saveProduct', { id: p._id, revision: p.updatedAt, product }, true)).status, 409);
      const result = await request('/api/store?q=' + suffix + '&category=Home&available=1&variant=' + 'Mint');
      assert.equal(result.status, 200, JSON.stringify(result.data));
      assert.equal(result.data.total, 1);
      assert.equal(result.data.products[0].description, 'Updated details');
      assert.equal(result.data.products[0].costMinor, undefined);
      assert.equal(result.data.products[0].variants[0].stock, 2);
      const detail = await fetch(site + '/products/' + product.slug).then((response) => response.text());
      assert.match(detail, /application\/ld\+json/);
      assert.match(detail, /Ceramic planter/);
      const category = await fetch(site + '/categories/home');
      assert.equal(category.status, 200);
      assert.match(await category.text(), /Ceramic planter/);
      const sitemap = await fetch(site + '/sitemap.xml').then((response) => response.text());
      assert.match(sitemap, new RegExp(product.slug));
      console.log('Sample product BSON bytes:', BSON.calculateObjectSize(await d.collection('products').findOne({ slug: product.slug })));
    });

    await t.test('quotes, idempotent checkout and variant restock', async () => {
      assert.ok(p, 'Create a product before submitting an order.');
      const admin = await request('/api/store?mode=admin&tab=Delivery', { admin: true });
      const config = { ...admin.data.config, cod: true, country: 'IN', deliveryMinor: 5000 };
      assert.equal((await store('saveSettings', { config }, true)).status, 200);
      assert.equal((await store('saveSettings', { config: { ...config, currency: 'AED' } }, true)).status, 409);
      const code = 'TEN-' + suffix;
      assert.equal((await store('saveCoupon', { coupon: { code, type: 'percent', value: 10, minimumMinor: 0,
        usageLimit: 2, active: true } }, true)).status, 200);
      const items = [{ id: p._id, sku: product.variants[0].sku, qty: 2 }];
      const quote = await store('quote', { items, coupon: code });
      assert.equal(quote.status, 200, JSON.stringify(quote.data));
      assert.equal(quote.data.totalMinor, 51800);
      assert.equal((await store('quote', { items, coupon: 'INVALID' })).status, 400);
      const details = { key: randomUUID(), items, coupon: code, expectedMinor: 51800, currency: 'INR',
        customer: { name: 'Test Buyer', phone: '+910000001234', country: 'IN', address: 'Test fixture address' } };
      assert.equal((await store('order', { ...details, expectedMinor: 100 })).status, 409);
      const submitted = await Promise.all([store('order', details), store('order', details)]);
      for (const result of submitted) assert.equal(result.status, 201, JSON.stringify(result.data));
      assert.equal(submitted[0].data.id, submitted[1].data.id);
      assert.equal((await store('quote', { items })).status, 409);
      const { data: listing } = await request('/api/store?mode=admin&tab=Orders&q=' + submitted[0].data.id, { admin: true });
      assert.equal(listing.rows.length, 1);
      assert.equal((await store('status', { id: listing.rows[0]._id, status: 'Cancelled' }, true)).status, 200);
      assert.equal((await store('status', { id: listing.rows[0]._id, status: 'Cancelled' }, true)).status, 200);
      assert.equal((await store('status', { id: listing.rows[0]._id, status: 'Confirmed' }, true)).status, 409);
      const restored = await request('/api/store?mode=bag&ids=' + p._id);
      assert.equal(restored.data.products[0].variants[0].stock, 2);
      assert.equal(await d.collection('inventoryTransactions').countDocuments({ orderId: (await d.collection('orders').findOne({ reference: submitted[0].data.id }))._id }), 2);
    });

    await t.test('dashboard metrics and invalid media uploads', async () => {
      const dash = await request('/api/store?mode=admin&tab=Dashboard', { admin: true });
      assert.equal(dash.status, 200, JSON.stringify(dash.data));
      assert.ok(dash.data.metrics.products.total > 0);
      const form = new FormData();
      form.append('file', new Blob(['test-invalid-file'], { type: 'image/png' }), 'invalid.png');
      const response = await fetch(site + '/api/store', { method: 'POST', body: form, headers: { Origin: site, Cookie: cookie } });
      assert.equal(response.status, 400);
      assert.equal((await store('logout')).status, 200);
    });
  } finally { await client.close(); }
});
