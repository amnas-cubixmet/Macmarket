import { MongoClient } from 'mongodb';
import { createHmac, timingSafeEqual, createHash, scrypt, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { StoreError } from './core.mjs';

const derive = promisify(scrypt);
export async function db() {
  if (!process.env.MONGODB_URI) throw new StoreError('Store database unavailable.', 503);
  if (!globalThis.macmarketMongo) {
    globalThis.macmarketMongo = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3500, maxPoolSize: 8,
    }).connect().catch((error) => {
      delete globalThis.macmarketMongo;
      throw error;
    });
  }
  const client = await globalThis.macmarketMongo;
  return { client, d: client.db(process.env.MONGODB_DB || 'macmarket') };
}

function mac(value) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new StoreError('Store session configuration unavailable.', 503);
  return createHmac('sha256', secret).update(value).digest('hex');
}
export function safeEqual(a, b) {
  const hash = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(String(a)), hash(String(b)));
}
export async function passwordHash(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + (await derive(password, salt, 64)).toString('hex');
}
export async function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash || typeof password !== 'string' || password.length > 200) return false;
  return safeEqual((await derive(password, salt, 64)).toString('hex'), hash);
}
export function token() {
  const value = Date.now() + 8 * 3600000 + '.' + randomBytes(16).toString('hex');
  return value + '.' + mac(value);
}
export function authorized(req) {
  try {
    const raw = req.cookies.get('macmarket_admin')?.value || '';
    const [time, nonce, signature, extra] = raw.split('.');
    return !extra && Number(time) > Date.now() && /^[a-f0-9]{32}$/.test(nonce)
      && safeEqual(mac(time + '.' + nonce), signature);
  } catch { return false; }
}
export function originOK(req) {
  const origin = req.headers.get('origin');
  const destination = process.env.STORE_URL || req.url;
  return Boolean(origin && origin === new URL(destination).origin);
}
export async function throttle(d, req, kind, max) {
  const address = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
  const key = mac(kind + ':' + address + ':' + Math.floor(Date.now() / 600000));
  const result = await d.collection('rateLimits').findOneAndUpdate(
    { _id: key }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 1200000) } },
    { upsert: true, returnDocument: 'after' },
  );
  if (result.count > max) throw new StoreError('Too many requests. Try again later.', 429);
}
