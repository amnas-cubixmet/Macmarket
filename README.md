# MACMARKET

MACMARKET is a Next.js storefront with a MongoDB catalogue, guest checkout, transactional inventory, and a mobile-friendly control panel at `/admin`. Products, pricing, stock, homepage sections, policies, regional delivery and payment availability are editable from the control panel.

## Run locally

1. Use Node 22 LTS and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set `MONGODB_URI` to a MongoDB replica-set connection, `MONGODB_DB` to the store database and `STORE_URL=http://localhost:3000`. Use a test database for development.
3. Generate a unique 12+ character admin password and a separate 32+ character `SESSION_SECRET`. Keep both outside Git. Login creates a scrypt-hashed owner credential in MongoDB on first use. You can remove `ADMIN_PASSWORD` from the deployment after the owner can sign in.
4. Run `npm run db:setup` before starting the app. The command creates indexes and required collections. It does not seed products or replace data. Run `npm run dev` and open `http://localhost:3000/admin`.
5. Set the three Cloudinary variables to enable admin uploads. Use a dedicated product environment for MACMARKET and keep its credentials server-side.

## Publish commercially on Netlify

1. In the store owner's Netlify team, import only `amnas-cubixmet/Macmarket` from GitHub and select `main`. Netlify detects the Next.js framework. The repository specifies Node 22 and the standard Next.js build.
2. In MongoDB Atlas, create a Free replica-set cluster, select a database region near the hosting region, and grant a dedicated user `readWrite` on the MACMARKET database. Configure access for your host's approved egress path and the workstation doing database setup. Keep production and development access separate. Run `npm run db:setup` once with the production URI in a secure environment.
3. In Netlify project settings, set `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET`, the temporary `ADMIN_PASSWORD`, and the three `CLOUDINARY_*` values. Set `STORE_URL` to the exact HTTPS production origin. Set `NEXT_PUBLIC_STORE_CURRENCY` if the empty store should default to AED. Configure the production secrets for the production context only.
4. Deploy the latest commit. Check the storefront, `/admin`, a published product, a category, `/robots.txt`, and `/sitemap.xml` on the real hostname.
5. In `/admin`, set region, currency, delivery charges or zones, taxes where applicable and verified policy text. Add real SKU photos and prices before enabling COD. With a designated test product, verify an upload from a phone, an order, and inventory restoration after cancellation. Remove the test product from publication after verification.

Free-tier eligibility and quotas come from the providers. Netlify documents commercial use within 300 free credits. Vercel Hobby is limited to personal, noncommercial use. Atlas Free allows 0.5 GB of BSON and indexes and throttles throughput and network use. Cloudinary Free allows production use with 25 shared credits. Hosting, original asset size, storage, transformations and image delivery need independent usage checks.

- [Netlify commercial web apps](https://www.netlify.com/solutions/web-applications/)
- [Atlas Free limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)
- [Cloudinary Free plan and credit accounting](https://cloudinary.com/documentation/developer_onboarding_faq_credits)
- [Vercel Hobby terms](https://vercel.com/docs/plans/hobby)

## Operating estimates

A local MongoDB test with 1,000 representative products, three photo URLs and one variant per product averaged 1,771 bytes of product BSON and 1,905 bytes per product including SKU mapping documents and measured indexes. The planning model rounds up to 3 KB per product, three images per product and 150 KB per delivered or optimized image. Orders, media metadata, audit events, product variants and customers add database consumption. Cloudinary stores derived sizes and its credit accounting includes bandwidth. Treat the 150 KB average as a model assumption and verify it with a batch of real store photos.

| Products | Product DB budget | Images at 3 per SKU | Image file budget |
| ---: | ---: | ---: | ---: |
| 100 | 0.3 MB | 300 | 45 MB |
| 500 | 1.5 MB | 1,500 | 225 MB |
| 1,000 | 3 MB | 3,000 | 450 MB |
| 2,000 | 6 MB | 6,000 | 900 MB |
| 5,000 | 15 MB | 15,000 | 2.25 GB |

Cloudinary accounts for approximately one credit per 1,000 transformations, 1 GB stored or 1 GB image bandwidth. At 150 KB per image response, 10,000 image responses transfer about 1.5 GB, excluding protocol overhead. Generating two new delivery sizes for 15,000 assets could consume 30 transformation credits during the rolling window. Add large catalogues in batches and track provider usage. MACMARKET compresses uploads into WebP and uses responsive delivery URLs. The media panel reports tracked source bytes. The Cloudinary console includes derived files and deliveries.

## Backups and recovery

Create encrypted database backups using MongoDB Database Tools from an approved workstation. Use `mongodump --uri "$MONGODB_URI" --db "$MONGODB_DB" --archive=macmarket.archive.gz --gzip` and keep backups separate from the repository. Restore to a disposable database with `mongorestore` and namespace remapping before attempting production recovery. Back up the Cloudinary originals separately or retain the canonical originals. Verify backups by checking product, order and stock counts and running the integration tests against a disposable replica set.

## Validation

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`. The GitHub workflow also runs `npm run test:api` against a disposable MongoDB replica set. To run it locally, prepare a database named `macmarket_test` or prefixed `macmarket_test_`, run the production build and server with the test environment, and set `MACMARKET_API_TEST_URL` to the exact server origin. The test creates synthetic products, coupons, orders and customer records in that test database.

The current store supports guest COD, pickup, inventory reservation and restocking, an owner account, validated media management, product and order CSV export for the displayed page, and regional delivery settings. Multi-user roles, customer sign-in, CSV import, payment gateways and email delivery remain outside this implementation. Provider credentials and hosting access are required for a production deployment.
