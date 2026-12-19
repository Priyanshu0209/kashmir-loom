# Kashmir Loom — a better 15-11 storefront, with a real backend

I was given [15-11.com](https://15-11.com/) to study and asked to build
something better in my own way, not a copy of it. The first version was
only a frontend. This version is a full store: an Angular shop in front
and a Node.js API with a proper database behind it, so accounts, carts
and orders actually work end to end.

**Author:** Priyanshu Pal

**Live demo:** https://kashmir-loom.vercel.app/
**Source code:** https://github.com/Priyanshu0209/kashmir-loom

One honest note about the live demo: the frontend is hosted on Vercel,
but the backend is not hosted yet, so on the live link you can browse
the whole catalogue (the shop falls back to its built-in product list
when the API is unreachable) while login and checkout need the backend
running. Run both locally, as below, and everything works.

## How to run it

You need Node.js (I used Node 24) and npm. Two terminals:

```bash
# Terminal 1 — backend API on http://localhost:4000
cd server
cp .env.example .env
npm install
npm run db:setup   # creates the local database and seeds 28 products
npm run dev

# Terminal 2 — Angular frontend on http://localhost:4200
npm install
npm start
```

Local development uses SQLite, so there is no database server to set up.
For production the same models run on Postgres — `server/README.md`
explains the switch, the environment variables, and how to deploy the
API (Render/Railway) with a hosted Postgres (Neon/Supabase).

Seeded accounts for trying it out (development only — change them
before deploying anywhere real):

| Account | Email | Password |
| --- | --- | --- |
| Admin | `admin@15-11.local` | `Admin@123` |
| Demo customer | `demo@15-11.local` | `Demo@123` |

Coupons to try at checkout: `WELCOME10` and `FESTIVE15`.

## What the shop does

- **Browse** — home, shop with filters (category, search, price, rating,
  in-stock, sorting) that live in the URL, category pages, search
  results, product pages with size-wise stock, a pincode delivery
  estimate, reviews, related products and recently viewed.
- **Buy** — guest cart that merges into your account when you log in,
  wishlist, address book, coupon codes, cash-on-delivery checkout.
  Prices and stock are always re-checked on the server, so a tampered
  request cannot change what an order costs.
- **Track** — order list and an order page with the
  placed → confirmed → shipped → delivered timeline, and cancellation
  while the order is still early.
- **Admin API** — dashboard stats, product create/edit/remove, stock
  updates and order status changes, behind an admin role.
- The usual pages too: about, contact (messages are saved), FAQ,
  shipping/returns, privacy, terms and a proper 404.

Every page has loading, empty and error states, and the layout is
checked at 320, 375, 768, 1024 and 1440 px with no sideways scrolling.

## How it is put together

```
src/            Angular frontend (standalone components, lazy routes)
  app/core/     API client, auth, cart, wishlist, orders, toasts
  app/pages/    home, shop, product, cart, checkout, account, orders...
  app/shared/   header, footer, product card, search, cart drawer
server/         Express + TypeScript API
  src/routes/   auth, catalogue, cart, account, orders, admin
  prisma/       schema (SQLite local / Postgres prod) and seed data
  tests/        API integration tests
  scripts/      end-to-end flow check and the 200-user load test
```

A few decisions I made along the way:

- **The catalogue has a fallback.** If the API is down, browsing still
  works from the product list built into the frontend, with a small
  honest notice. Account and checkout actions never pretend to succeed —
  they tell you the server could not be reached.
- **Money is integer rupees** everywhere, and shipping is free above
  ₹999, otherwise ₹79. The frontend and backend share that rule.
- **Passwords use scrypt** from Node's crypto module. I started with
  bcryptjs, but the pure-JS hashing blocked the whole server for about
  180 ms per login, which showed up badly in load testing.
- **The catalogue is cached for 15 seconds** in memory and cleared
  whenever a product or stock changes. Checkout never reads the cache;
  it re-reads prices and stock inside the database transaction.

## Testing

```bash
cd server && npm test                    # 30 API integration tests
node server/scripts/e2e-flow.mjs         # register -> checkout -> admin
node server/scripts/load-test.mjs        # 200 virtual shoppers, 30s
npx ng build                             # production frontend build
```

The load test mixes browsing, search, cart and checkout with
human-like pauses. Last local run: 6,535 requests, 0 errors, p50
26 ms, p95 713 ms, 306 completed checkouts — on SQLite, on the same
machine that was generating the load. The first run was much worse;
the fixes (cache, WAL mode, queued single connection, scrypt, saner
rate limits) are noted in `server/README.md`.

## A note on the photos

The company did not share their product photo library, so product
photos point to free stock photos that match each item. If a photo
ever fails to load, the card falls back to the product's colour tint
instead of a broken-image box. Swapping in real photos later is a data
change, not a code change.
