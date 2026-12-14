# Frontend demonstration — work in progress

This branch adds a local catalogue (24 fictional products), public demo routes, component-based storefront, local cart and wishlist, search/filter/sort, and a non-submitting checkout. INR is used as a sample currency. The existing hero asset is reused. Product and category photographs are NOT yet available; the product images arrays are intentionally empty rather than using unlicensed or unrelated images. Original supplied visual references were not available for inspection in this session.

The existing database/admin/API modules remain intact for future integration. The demo UI does not call them. Original storefront routes remain in Git history; admin and legacy information routes are not part of the demo UI and may still need database configuration if directly visited. No payment is performed. Only demo product identifiers, counts and wishlist/recent history are saved in local storage; no form details are transmitted or persisted.

This is a partial implementation, not acceptance-ready. Before merge: add licensed/owned local product and category photography, verify the existing banner rights, refine design using reference images, finish image-driven marketing sections and newsletter preview, add mobile filter drawer and suggestions, run production build, lint, typecheck, tests and browser checks at every requested width. Check the legacy integration suite separately and do not publish a real commercial shop.

