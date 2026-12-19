// 200 virtual users against my own local backend.
// Mix: 70% browse, 15% search/filter, 10% cart, 5% checkout.
// Each virtual user gets its own source IP header (200 real shoppers are
// not behind one IP) and pauses 0.3-1.2s between actions like a person.
// Usage: node load-test.mjs [baseUrl] [users] [seconds]
const BASE = process.argv[2] || 'http://localhost:4000/api/v1';
const USERS = Number(process.argv[3] || 200);
const SECONDS = Number(process.argv[4] || 30);
const latencies = []; let errors = 0, total = 0; const byKind = {};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function hit(kind, path, options = {}) {
  const start = performance.now(); total++;
  byKind[kind] = byKind[kind] || { n: 0, err: 0 }; byKind[kind].n++;
  try {
    const res = await fetch(BASE + path, options);
    await res.text();
    if (res.status >= 400) { errors++; byKind[kind].err++; }
  } catch { errors++; byKind[kind].err++; }
  latencies.push(performance.now() - start);
}

// Give the checkout product deep stock first, like a stocked store would.
async function restock() {
  const login = await fetch(BASE + '/auth/login', { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@kashmirloom.local', password: 'Admin@123' }) });
  const { token } = await login.json();
  const prod = await (await fetch(BASE + '/products/kashmiri-pashmina-shawl')).json();
  await fetch(`${BASE}/admin/products/${prod.id}/stock`, { method: 'PATCH',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ size: 'One Size', stock: 100000 }) });
}

async function registerUser(i, ip) {
  const res = await fetch(BASE + '/auth/register', { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify({ name: `Load User ${i}`, email: `load${i}-${Date.now()}@test.local`, password: 'LoadTest@123' }) });
  return (await res.json().catch(() => ({}))).token;
}

const slugs = ['kashmiri-pashmina-shawl', 'chikankari-cotton-kurta', 'linen-casual-shirt'];
const searches = ['kurta', 'shawl', 'shirt', 'watch', 'bag'];
const cats = ['shawls', 'kurtas', 'shirts', 'watches', 'bags'];

async function virtualUser(i, deadline) {
  const ip = `10.0.${Math.floor(i / 250)}.${(i % 250) + 1}`;
  const ipHeader = { 'x-forwarded-for': ip };
  let token = null;
  while (Date.now() < deadline) {
    const roll = Math.random();
    if (roll < 0.70) {
      await hit('browse', pick(['/products?limit=12', '/products?category=' + pick(cats), '/products/' + pick(slugs), '/categories']), { headers: ipHeader });
    } else if (roll < 0.85) {
      await hit('search', `/products?search=${pick(searches)}&sort=price-asc&limit=12`, { headers: ipHeader });
    } else if (roll < 0.95) {
      if (!token) token = await registerUser(i, ip).catch(() => null);
      if (token) await hit('cart', '/cart', { headers: { ...ipHeader, authorization: `Bearer ${token}` } });
    } else {
      if (!token) token = await registerUser(i, ip).catch(() => null);
      if (token) {
        const h = { ...ipHeader, authorization: `Bearer ${token}`, 'content-type': 'application/json' };
        await hit('checkout-add', '/cart/items', { method: 'POST', headers: h,
          body: JSON.stringify({ productSlug: 'kashmiri-pashmina-shawl', size: 'One Size', quantity: 1 }) });
        await hit('checkout', '/orders', { method: 'POST', headers: h,
          body: JSON.stringify({ paymentMethod: 'COD', address: { fullName: 'Load User', phone: '9876543210',
            line1: '1 Test Street', city: 'Kanpur', state: 'Uttar Pradesh', pincode: '208001' } }) });
      }
    }
    await sleep(300 + Math.random() * 900);
  }
}

await restock();
const deadline = Date.now() + SECONDS * 1000;
const t0 = Date.now();
await Promise.all(Array.from({ length: USERS }, (_, i) =>
  sleep((i / USERS) * 5000).then(() => virtualUser(i, deadline))));
const elapsed = (Date.now() - t0) / 1000;
latencies.sort((a, b) => a - b);
const pct = (p) => +latencies[Math.min(latencies.length - 1, Math.floor(p / 100 * latencies.length))].toFixed(1);
console.log(JSON.stringify({ users: USERS, seconds: SECONDS, requests: total,
  throughput_rps: +(total / elapsed).toFixed(1), errors,
  error_rate_pct: +(100 * errors / total).toFixed(2),
  latency_ms: { p50: pct(50), p90: pct(90), p95: pct(95), p99: pct(99), max: +latencies.at(-1).toFixed(1) },
  byKind }, null, 2));
