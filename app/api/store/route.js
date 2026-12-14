import { NextResponse } from 'next/server';
import { db, authorized, token, passwordHash, verifyPassword, originOK, throttle } from '../../../lib/server';
import { StoreError } from '../../../lib/core.mjs';
import { adminData, saveProduct, saveSettings, saveTaxonomy, saveCoupon } from '../../../lib/admin-store';
import { publicProducts, publicByIds, objectId } from '../../../lib/catalog';
import { orderQuote, placeOrder, updateOrder } from '../../../lib/orders';
import { uploadMedia, removeMedia } from '../../../lib/media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (value, status = 200) => NextResponse.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } });
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 28800 };
const errorResponse = (error) => {
  if (error instanceof StoreError) return json({ error: error.message }, error.status);
  if (error instanceof SyntaxError) return json({ error: 'Invalid request.' }, 400);
  if (error.code === 11000) return json({ error: 'This unique record already exists.' }, 409);
  console.error('Macmarket request failed', error.name, error.code || '');
  return json({ error: 'Store service unavailable. Try again shortly.' }, 503);
};
export async function GET(req) {
  try {
    const search = req.nextUrl.searchParams;
    const mode = search.get('mode');
    if (mode === 'admin' && !authorized(req)) return json({ error: 'Sign in required.' }, 401);
    const { d } = await db();
    if (mode === 'admin') return json(await adminData(d, search));
    if (mode === 'bag') return json({ products: await publicByIds(d, (search.get('ids') || '').split(',')) });
    return json(await publicProducts(d, Object.fromEntries(search)));
  } catch (error) { return errorResponse(error); }
}
async function login(d, input) {
  if (typeof input.password !== 'string' || input.password.length > 200) return json({ error: 'Invalid credentials.' }, 401);
  const accounts = d.collection('administrators');
  let admin = await accounts.findOne({ _id: 'owner' });
  const bootstrap = process.env.ADMIN_PASSWORD;
  if (!admin && bootstrap && bootstrap.length >= 12) {
    const hash = await passwordHash(bootstrap);
    await accounts.updateOne({ _id: 'owner' }, { $setOnInsert: { hash, createdAt: new Date() } }, { upsert: true });
    admin = await accounts.findOne({ _id: 'owner' });
  }
  if (!await verifyPassword(input.password, admin?.hash)) return json({ error: 'Invalid credentials.' }, 401);
  const result = json({ ok: true });
  result.cookies.set('macmarket_admin', token(), cookie);
  return result;
}
export async function POST(req) {
  if (!originOK(req)) return json({ error: 'Invalid request origin.' }, 403);
  try {
    if ((req.headers.get('content-type') || '').includes('multipart/form-data')) {
      if (!authorized(req)) return json({ error: 'Sign in required.' }, 401);
      const { d } = await db();
      await throttle(d, req, 'media', 45);
      return json(await uploadMedia(d, req), 201);
    }
    if (Number(req.headers.get('content-length')) > 100000) return json({ error: 'Request too large.' }, 413);
    const raw = await req.text();
    if (raw.length > 100000) return json({ error: 'Request too large.' }, 413);
    const input = JSON.parse(raw);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return json({ error: 'Invalid request.' }, 400);
    const { action } = input;
    if (action === 'logout') {
      const result = json({ ok: true });
      result.cookies.set('macmarket_admin', '', { ...cookie, maxAge: 0 });
      return result;
    }
    if (!['login', 'quote', 'order'].includes(action) && !authorized(req)) return json({ error: 'Sign in required.' }, 401);
    const { client, d } = await db();
    if (action === 'login') {
      await throttle(d, req, 'login', 10);
      return login(d, input);
    }
    if (action === 'quote') {
      await throttle(d, req, 'quote', 80);
      const { subtotal, discount, delivery, estimate, tax, totalMinor, currency } = await orderQuote(d, input);
      return json({ subtotal, discount, delivery, estimate, tax, totalMinor, currency });
    }
    if (action === 'order') {
      await throttle(d, req, 'order', 25);
      return json({ id: await placeOrder(client, d, input) }, 201);
    }
    await throttle(d, req, 'admin', 120);
    if (action === 'saveProduct') await saveProduct(client, d, input);
    else if (action === 'archive') {
      const id = objectId(input.id);
      await d.collection('products').updateOne({ _id: id }, { $set: { archived: true, active: false, updatedAt: new Date() } });
      await d.collection('auditLogs').insertOne({ action: 'product.archive', target: id, createdAt: new Date() });
    } else if (action === 'status') await updateOrder(client, d, input);
    else if (action === 'saveSettings') await saveSettings(client, d, input);
    else if (action === 'saveTaxonomy') await saveTaxonomy(d, input);
    else if (action === 'saveCoupon') await saveCoupon(d, input);
    else if (action === 'removeMedia') await removeMedia(client, d, input.id);
    else return json({ error: 'Unknown action.' }, 400);
    return json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
