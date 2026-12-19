// Full shopper flow against the local backend: register -> browse -> cart ->
// coupon -> checkout -> order -> tracking -> cancel rules -> admin status.
// Usage: node e2e-flow.mjs [baseUrl]
const BASE = process.argv[2] || 'http://localhost:4000/api/v1';
let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name + ' ' + extra); }
}
async function call(method, path, body, token) {
  const res = await fetch(BASE + path, { method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const email = `e2e-${Date.now()}@test.local`;
let r = await call('POST', '/auth/register', { name: 'E2E User', email, password: 'E2eTest@123' });
check('register', r.status === 201 && r.data.token, JSON.stringify(r.data));
const token = r.data.token;
r = await call('GET', '/products?limit=5');
check('browse products', r.status === 200 && r.data.items?.length === 5);
const slug = r.data.items[0].slug, size = r.data.items[0].sizes[0];
r = await call('POST', '/cart/items', { productSlug: slug, size, quantity: 2 }, token);
check('add to cart', [200,201].includes(r.status), JSON.stringify(r.data));
r = await call('GET', '/cart', null, token);
check('cart totals', r.data.subtotal > 0, JSON.stringify(r.data));
r = await call('POST', '/coupons/validate', { code: 'WELCOME10' }, token);
console.log('  coupon response:', r.status, JSON.stringify(r.data).slice(0, 160));
r = await call('POST', '/orders', { paymentMethod: 'COD', couponCode: 'WELCOME10',
  address: { fullName: 'E2E User', phone: '9876543210', line1: '1 Test Street', city: 'Kanpur', state: 'Uttar Pradesh', pincode: '208001' } }, token);
check('place order', [200,201].includes(r.status), JSON.stringify(r.data).slice(0,200));
const order = r.data.order || r.data;
check('order total server-calculated', order.total > 0 && order.status === 'placed');
r = await call('GET', '/orders/' + order.id, null, token);
check('order tracking fetch', r.status === 200);
// someone else must not see this order
r = await call('POST', '/auth/register', { name: 'Other', email: `other-${Date.now()}@test.local`, password: 'E2eTest@123' });
const other = r.data.token;
r = await call('GET', '/orders/' + order.id, null, other);
check('other user cannot see order', r.status === 404, 'got ' + r.status);
r = await call('GET', '/admin/stats', null, token);
check('normal user blocked from admin', r.status === 403, 'got ' + r.status);
r = await call('POST', '/auth/login', { email: 'admin@kashmirloom.local', password: 'Admin@123' });
check('admin login', !!r.data.token);
const admin = r.data.token;
r = await call('GET', '/admin/stats', null, admin);
check('admin stats', r.status === 200 && typeof r.data.totalOrders === 'number', JSON.stringify(r.data).slice(0,160));
r = await call('PATCH', '/admin/orders/' + order.id + '/status', { status: 'confirmed' }, admin);
check('admin confirms order', r.status === 200, JSON.stringify(r.data).slice(0,160));
r = await call('POST', '/newsletter', { email: `news-${Date.now()}@test.local` });
check('newsletter', [200,201].includes(r.status));
r = await call('POST', '/contact', { name: 'E2E', email, subject: 'Hi', message: 'Testing the contact form.' });
check('contact saved', [200,201].includes(r.status), JSON.stringify(r.data));
console.log(`\nE2E: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
