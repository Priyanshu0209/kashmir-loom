# Kashmir Loom — Backend API

Backend for Kashmir Loom, my handcrafted-goods store where every
product carries a Craft Passport (maker, technique, origin, making
time). It serves: catalogue, accounts, cart,
wishlist, coupons, cash-on-delivery checkout, reviews and an admin API.

**Author:** Priyanshu Pal

**Stack:** Node.js + Express + TypeScript + Prisma. SQLite for local
development (zero setup), Postgres in production. Validation with zod,
passwords hashed with scrypt (Node's built-in crypto, so hashing never
blocks the event loop), sessions as JWTs.

## Quick start (local)

```bash
cd server
cp .env.example .env
npm install
npm run db:setup   # prisma generate + create dev.db + seed catalogue
npm run dev        # http://localhost:4000  (Swagger UI at /api-docs)
```

The seed loads the same 14 categories and 28 products the frontend shows,
each with its Craft Passport filled in (sample maker data for the demo
catalogue),
plus two development accounts and two coupons:

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| Admin | `admin@kashmirloom.local` | `Admin@123` | admin |
| Demo customer | `demo@kashmirloom.local` | `Demo@123` | user |

Coupons: `WELCOME10` (10% off, min ₹999) and `FESTIVE15` (15% off, min ₹2499).

> These are **development-only** credentials. Change the admin password
> before deploying anywhere real.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with auto-reload (tsx watch) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server |
| `npm run db:push` | Sync the SQLite schema to `dev.db` |
| `npm run db:seed` | Seed/refresh catalogue, users and coupons |
| `npm run db:setup` | generate + push + seed in one go |
| `npm test` | Integration tests (own seeded `prisma/test.db`) |

## API overview

Base URL: `http://localhost:4000/api/v1`. All responses are JSON; errors
look like `{ "error": "message" }`. Routes marked 🔒 need an
`Authorization: Bearer <token>` header (token comes from register/login).
Full interactive docs: **`/api-docs`** (Swagger UI), raw spec at
`/api/v1/openapi.json`.

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /health` | – | Health check, database connectivity included (503 if DB is down) |
| `GET /makers` | – | Karigar list with dukaan stats (`place, page, limit`) |
| `GET /makers/:slug` | – | One karigar + their products |
| `GET /places` | – | Places the catalogue comes from (Safar map) |
| `GET /categories` | – | Categories with product counts |
| `GET /products` | – | List: `search, category, minPrice, maxPrice, minRating, inStock, sort (price-asc/price-desc/discount/rating/newest/popular), page, limit` |
| `GET /products/:slug` | – | Product detail |
| `GET /products/:slug/related` | – | Related products |
| `GET /products/:slug/reviews` | – | Reviews for a product |
| `POST /products/:slug/reviews` | 🔒 | Write/update your review (verified-purchase flag set automatically) |
| `POST /auth/register` | – | Create account → `{ token, user }` |
| `POST /auth/login` | – | Log in → `{ token, user }` |
| `GET /auth/me` | 🔒 | Current user |
| `POST /auth/logout` | 🔒 | Log out (client discards the token) |
| `POST /auth/forgot-password` | – | Start password reset (see note below) |
| `POST /auth/reset-password` | – | Finish password reset |
| `GET /cart` | 🔒 | Your cart with server-priced totals |
| `POST /cart/items` | 🔒 | Add `{ productSlug, size, quantity }` |
| `PATCH /cart/items/:id` | 🔒 | Change quantity |
| `DELETE /cart/items/:id` | 🔒 | Remove item |
| `POST /cart/merge` | 🔒 | Merge a guest cart after login (capped by stock) |
| `GET /wishlist` | 🔒 | Wishlist products |
| `POST /wishlist` | 🔒 | Add `{ productSlug }` |
| `DELETE /wishlist/:slug` | 🔒 | Remove from wishlist |
| `GET/POST /addresses` | 🔒 | List / save addresses |
| `PATCH/DELETE /addresses/:id` | 🔒 | Edit / delete your address |
| `POST /coupons/validate` | 🔒 | Preview a coupon against your cart |
| `POST /orders` | 🔒 | Checkout. `paymentMethod`: `COD`, `UPI`, `CARD`, `NETBANKING` or `WALLET`. Send `addressId` **or** inline `address`, optional `couponCode`. Total is recalculated on the server — client-sent amounts are ignored. Online orders return a Razorpay `payment` session. Free shipping ≥ ₹999, else ₹79. |
| `GET /orders` | 🔒 | Your orders |
| `GET /orders/:id` | 🔒 | One order (yours, or any order for admin) |
| `POST /orders/:id/cancel` | 🔒 | Cancel a placed/confirmed order (restocks) |
| `GET /payments/config` | – | Online payment on/off + Razorpay key id (secret kabhi nahi) |
| `POST /payments/verify` | 🔒 | Verify Razorpay signature, mark order paid |
| `POST /payments/orders/:id/retry` | 🔒 | Fresh Razorpay order for an unpaid online order |
| `POST /payments/webhook` | Razorpay | `payment.captured` / `payment.failed`, signature-verified, idempotent |
| `POST /newsletter` | – | Subscribe (duplicates get a friendly message) |
| `POST /contact` | – | Save a contact message |
| `GET /admin/stats` | 🔒 admin | Orders, revenue, users, products, low stock, recent orders |
| `GET /admin/orders` | 🔒 admin | All orders |
| `PATCH /admin/orders/:id/status` | 🔒 admin | `placed/confirmed/shipped/delivered/cancelled` (delivered COD ⇒ paid; cancelling restocks) |
| `POST /admin/products` | 🔒 admin | Create product (with `variants: [{size, stock}]`) |
| `PATCH /admin/products/:id` | 🔒 admin | Edit product |
| `DELETE /admin/products/:id` | 🔒 admin | Soft delete (hidden from shop, order history kept) |
| `PATCH /admin/products/:id/stock` | 🔒 admin | Set stock for one size |

### Password reset note

No email provider is wired up yet, so `POST /auth/forgot-password` stores a
hashed, 1-hour reset token and — **only outside production** — returns the
raw `resetToken` in the response so the flow can be tested end to end.
In production it returns just the generic message; hook an email sender
into `src/routes/auth.ts` where the TODO is.

## Project layout

```
server/
  prisma/
    schema.prisma            # local dev (SQLite)
    schema.postgres.prisma   # production (Postgres), identical models
    seed.ts / seed-data.ts   # catalogue + dev users + coupons
  src/
    index.ts        # start server, graceful shutdown
    app.ts          # express setup: helmet, cors, rate limits, routes
    config.ts       # env settings + shipping rules
    db.ts           # shared Prisma client
    openapi.ts      # hand-written OpenAPI spec
    middleware/     # auth (JWT), error handling
    routes/         # auth, catalog, makers, payments, cart, account, orders, misc, admin
    utils/          # serializers, cart helpers
  tests/            # vitest + supertest integration tests
```

Design choices worth knowing:

- **Money is integer rupees** everywhere — no float rounding surprises.
- **Checkout is one database transaction**: stock check, stock decrement,
  order creation and cart clearing either all happen or none do.
- **Orders snapshot** product name/size/price and the delivery address, so
  later catalogue edits never rewrite order history.
- **No database enums/Json columns**, so the SQLite and Postgres schemas
  stay identical; allowed values are validated with zod in the API layer.
- **Makers are real rows** (`Maker` model), products link to them, and the
  Craft Passport fields stay on the product as the snapshot from listing
  time. `/makers` stats come from two grouped queries, not N+1.
- **Seed is safe on every deploy**: upserts only, and it never resets
  stock or review aggregates, so re-seeding cannot un-sell a piece.
- **Ownership is scoped in the query itself** (`where: { id, userId }`),
  so another customer's order/address/cart item is a plain 404.
- **Catalogue reads are cached 15s** and cleared on any successful write;
  checkout always re-reads price and stock from the database.

## Online payment (Razorpay) — keys kaise lagayein

Checkout par UPI, card, netbanking, wallet aur COD — sab options dikhte
hain. Jab tak Razorpay keys setup nahi hoti, online option sach bata
deta hai ("setup ho raha hai") aur COD chalta rehta hai. Jhoothi
payment success kabhi nahi dikhti.

Keys lagane ke steps (Priyanshu ke liye):

1. [razorpay.com](https://razorpay.com) par account banao (business
   details + bank account lagega; pehle **test mode** me try kar sakte ho).
2. Dashboard → **Settings → API Keys** → test keys generate karo.
   `Key Id` aur `Key Secret` milega — secret sirf ek baar dikhta hai,
   kahin safe likh lo, code/chat me kabhi mat daalo.
3. Dashboard → **Settings → Webhooks** → naya webhook banao:
   URL `https://kashmir-loom.vercel.app/api/v1/payments/webhook`,
   events `payment.captured` aur `payment.failed`, aur ek secret
   rakho (khud ka banaya hua lamba random shabd).
4. Vercel project → **Settings → Environment Variables** me ye teen
   daalo (Production + Preview): `RAZORPAY_KEY_ID`,
   `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
5. Redeploy karo. Checkout par online payment apne aap chalu ho
   jayega — `GET /api/v1/payments/config` me `onlineEnabled: true`
   dikhega.
6. Test mode me Razorpay ke test UPI/card se ek order karke dekho,
   phir live keys se badal do (step 2 me live keys alag milti hain).

Payment ka hisaab server par rehta hai: Razorpay order hamare order
total se banta hai, checkout ke baad signature
`HMAC_SHA256(order_id|payment_id, secret)` verify hota hai tabhi
order paid hota hai, aur webhook bhi signature + event-id se
idempotent hai — Razorpay dobara bheje to kuch dobara nahi hota.

## Production: switching to Postgres

1. Create a Postgres database (Neon, Supabase, Railway, …) and copy its
   connection string.
2. Set `DATABASE_URL` to that string (with `?sslmode=require` if your
   provider asks for it).
3. Generate the client and create tables from the Postgres schema:

   ```bash
   npm run db:generate:prod
   npx prisma db push --schema prisma/schema.postgres.prisma
   # or, for migration history: npx prisma migrate dev --schema prisma/schema.postgres.prisma
   npm run db:seed
   ```

4. Build and run: `npm run build && npm start`.

The only difference between the two schema files is the datasource
provider — models, relations and indexes are identical.

## Deployment: Vercel + Neon (how the live site runs)

The shop and this API deploy as one Vercel project. `api/index.js`
at the repo root serves this Express app under `/api/v1` on the shop's
own domain (`vercel.json` rewrites every `/api/*` request to that one
function; a `[...path]` catch-all file only matched one path segment,
so nested routes never reached Express), and `scripts/vercel-build.sh`
does the rest at build time:
install, generate the Postgres Prisma client, push the schema, seed
the catalogue (idempotent upserts), compile the API, build Angular.

To go live from scratch:

1. Connect a Neon Postgres database to the Vercel project (Marketplace
   integration) — it sets `DATABASE_URL` and friends for you.
2. Add `JWT_SECRET` (a long random string) to the Vercel environment.
   Without it the API still runs, but logins will not survive cold
   starts; it logs a clear warning instead of using a known secret.
3. Redeploy. The build pushes the schema and seeds automatically.
4. Change the seeded admin password right after the first deploy.

The same server also runs anywhere Node runs (`npm run build &&
npm start` with `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`
and `CORS_ORIGIN` set) if you ever want it off serverless.

## Load test

`scripts/load-test.mjs` runs 200 virtual shoppers against a local server
(70% browsing, 15% search, 10% cart, 5% checkout, with human-like pauses):

```bash
node scripts/load-test.mjs http://localhost:4000/api/v1 200 30
node scripts/e2e-flow.mjs   # full register -> checkout -> admin flow
```

Latest local run (19 Dec 2026, SQLite, same machine, after the
Craft Passport fields landed): 3,802 requests in 20s at 200 virtual
users, 0 errors, p50 97ms, p95 764ms. Getting
there took a few fixes worth knowing about: a catalogue cache (15s,
cleared on writes), SQLite WAL mode with a single queued connection,
scrypt instead of pure-JS bcrypt, and rate limits that do not punish
shared IPs. On Postgres these numbers should only improve.
