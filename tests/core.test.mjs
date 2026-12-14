import test from 'node:test';
import assert from 'node:assert/strict';
import { product, basket, customer, coupon, defaultSettings, discountFor, storeSettings, transitions } from '../lib/core.mjs';

const item = { name: 'Test', category: 'Home', price: 12.99, stock: 3 };
test('product prices use integer minor units', () => {
  assert.equal(product(item).priceMinor, 1299);
  assert.throws(() => product({ ...item, price: -1 }));
  assert.throws(() => product({ ...item, quantity: 3, stock: '' }));
  assert.throws(() => product({ ...item, originalPrice: 2 }));
});
test('variant prices use minor units and SKUs are unique', () => {
  const variant = { name: 'Blue', sku: 'blue-01', price: 7.55, stock: 2 };
  assert.deepEqual(product({ ...item, variants: [variant] }).variants, [
    { name: 'Blue', sku: 'BLUE-01', priceMinor: 755, stock: 2 },
  ]);
  assert.throws(() => product({ ...item, variants: [variant, variant] }));
});
const id = '0123456789abcdef01234567';
test('basket aggregates quantities separately by variant', () => {
  assert.deepEqual(basket([{ id, qty: 2 }, { id, qty: 3 }, { id, sku: 'blue', qty: 1 }]),
    [{ id, qty: 5 }, { id, sku: 'BLUE', qty: 1 }]);
  assert.throws(() => basket([{ id, qty: 0 }]));
  assert.throws(() => basket([{ id, qty: 12 }, { id, qty: 9 }]));
});
test('validates contact details and requires an address for delivery', () => {
  assert.throws(() => customer({ name: 'x', phone: 'x', address: 'x' }));
  assert.throws(() => customer({ name: 'Test', phone: '+910000000000' }));
  assert.equal(customer({ name: 'Test', phone: '+910000000000' }, 'pickup').address, '');
});
test('cancelled orders stay closed and delivered orders can only be returned', () => {
  assert.deepEqual(transitions.Cancelled, []);
  assert.deepEqual(transitions.Delivered, ['Returned']);
});
test('settings default to disabled ordering and reject unsafe links', () => {
  assert.equal(storeSettings(defaultSettings).cod, false);
  assert.throws(() => storeSettings({ ...defaultSettings, heroLink: '//example.org' }));
  assert.throws(() => storeSettings({ ...defaultSettings, navigation: [{ label: 'Bad', url: '/\\example.org' }] }));
});
test('coupons apply only to eligible products and validate expiry', () => {
  const promo = coupon({ code: 'TEN', type: 'percent', value: 10, minimumMinor: 1000,
    usageLimit: 1, category: 'Home', active: true, expires: '2026-12-15' });
  const lines = [{ id, category: 'Home', priceMinor: 500, qty: 2 }, { id, category: 'Other', priceMinor: 500, qty: 1 }];
  assert.equal(discountFor(promo, lines, 1500, new Date('2026-12-14')), 100);
  assert.throws(() => discountFor({ ...promo, used: 1 }, lines, 1500, new Date('2026-12-14')));
  assert.throws(() => discountFor(promo, lines, 1500, new Date('2026-12-16')));
});
