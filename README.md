# Macmarket

Premium mobile-first store and protected mobile-friendly control panel. Next.js + MongoDB Atlas + Cloudinary. The storefront is available at / and management at /admin.

## Setup
1. Install Node 22 and run npm install. Copy .env.example to .env.local.
2. Create a MongoDB Atlas database user with readWrite only on macmarket, configure network access and set MONGODB_URI. Never commit secrets. Create TTL index on rateLimits.expiresAt with expireAfterSeconds: 0. Recommended indexes: products(active,featured,createdAt), orders(createdAt).
3. Create a Cloudinary account and set cloud name, API key and secret. Uploads are signed on the server. Images are stored outside MongoDB. Upload JPG, PNG or WebP under 4 MB, maximum six photos per product.
4. Set ADMIN_PASSWORD to a unique random password of at least 12 characters and SESSION_SECRET to a separate random secret of at least 32 characters. Use HTTPS in production.
5. Set NEXT_PUBLIC_STORE_CURRENCY to your currency (default INR). Do not change after accepting orders without migrating prices. Run npm test and npm run build, then npm start or deploy to a commercial-use-permitted host.
6. Sign in at /admin. Add actual products, images, category, price and stock. No fictional catalog is seeded.

## Features and boundaries
Catalog, search, category filter, price sorting, image gallery, local cart, cash-on-delivery order submission, server-side price calculation, transactional stock reservation, admin product editing/archive and order transitions with restocking on cancellation. Product and order lists are capped at 1000 and 200 respectively; pagination is required before scaling. Metrics describe loaded records only. Removing a photo detaches it from the listing; delete unused assets in Cloudinary separately. No online payment integration, shipping fee rules, tax engine, customer login, returns portal or live hosting is included. Order confirmation and fulfillment are manual. Before production, configure indexes, test against a real Atlas cluster, confirm delivery/payment policy, add legal/contact pages and verify security, backup and monitoring. Free service quotas are subject to provider terms.
