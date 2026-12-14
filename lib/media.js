import { createHash, randomUUID } from 'node:crypto';
import { StoreError } from './core.mjs';

function credentials() {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) throw new StoreError('Configure Cloudinary to manage images.', 503);
  return { cloud, key, secret };
}
async function cloudImage(action, fields, file) {
  const { cloud, key, secret } = credentials();
  const entries = Object.entries({ ...fields, timestamp: String(Math.floor(Date.now() / 1000)) }).sort(([a], [b]) => a.localeCompare(b));
  const signature = createHash('sha256').update(entries.map(([k, v]) => k + '=' + v).join('&') + secret).digest('hex');
  const data = new FormData();
  for (const [k, v] of [...entries, ['api_key', key], ['signature', signature]]) data.append(k, v);
  if (file) data.append('file', file);
  let response;
  try {
    response = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(cloud) + '/image/' + action,
      { method: 'POST', body: data, signal: AbortSignal.timeout(25000) });
  } catch { throw new StoreError('The image service is unavailable. Try again.', 502); }
  if (!response.ok) throw new StoreError('The image service could not complete the request.', 502);
  return response.json();
}
const formats = {
  'image/jpeg': (bytes) => bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/webp': (bytes) => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
};

export async function uploadMedia(d, req) {
  const bytes = Number(req.headers.get('content-length'));
  if (bytes > 4_100_000) throw new StoreError('Image is too large.', 413);
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || file.size > 4_000_000 || !Object.hasOwn(formats, file.type)
      || !formats[file.type](Buffer.from(await file.slice(0, 12).arrayBuffer()))) {
    throw new StoreError('Choose a JPG, PNG or WebP under 4 MB.');
  }
  const hash = createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex');
  const state = d.collection('media');
  const existing = await state.findOne({ hash, state: 'ready' });
  if (existing) return { url: existing.url };
  const assigned = 'macmarket/' + randomUUID();
  const date = new Date();
  await state.insertOne({ _id: assigned, hash, state: 'uploading', createdAt: date });
  const result = await cloudImage('upload', {
    public_id: assigned, overwrite: 'false', transformation: 'c_limit,h_1800,w_1800/q_auto:good', format: 'webp',
  }, file);
  const media = { url: result.secure_url, width: result.width, height: result.height, bytes: result.bytes, state: 'ready' };
  if (result.public_id !== assigned || typeof media.url !== 'string' || !media.url.startsWith('https://res.cloudinary.com/')) {
    throw new StoreError('The image service returned an invalid image.', 502);
  }
  await state.updateOne({ _id: assigned }, { $set: media });
  return { url: media.url };
}

export async function removeMedia(client, d, key) {
  if (typeof key !== 'string' || !/^macmarket\/[a-f0-9-]{36}$/.test(key)) throw new StoreError('Invalid image reference.');
  const session = client.startSession();
  const media = d.collection('media');
  try {
    await session.withTransaction(async () => {
      const doc = await media.findOne({ _id: key, state: 'ready' }, { session });
      if (!doc) throw new StoreError('Image not found.', 404);
      const product = await d.collection('products').findOne({ images: doc.url }, { session });
      const website = await d.collection('websiteSettings').findOne({ $or:
        ['heroImage', 'mobileHeroImage', 'logo', 'favicon'].map((field) => ({ [field]: doc.url })) }, { session });
      if (product || website) throw new StoreError('Detach this image from products or website content before deletion.', 409);
      await media.updateOne({ _id: key }, { $set: { state: 'deleting' } }, { session });
    });
  } finally { await session.endSession(); }
  try {
    const result = await cloudImage('destroy', { public_id: key, invalidate: 'true' });
    if (result.result !== 'ok' && result.result !== 'not found') throw new StoreError('Image deletion could not be confirmed.', 502);
  } catch (error) {
    await media.updateOne({ _id: key }, { $set: { state: 'deletePending' } });
    throw error;
  }
  // Keep a lightweight tombstone, so a stale edit cannot reattach a deleted URL.
  await media.updateOne({ _id: key }, { $set: { state: 'deleted', bytes: 0 } });
}
