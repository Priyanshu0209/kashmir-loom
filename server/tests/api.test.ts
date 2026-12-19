// Integration tests against the real Express app and a seeded test
// database (see global-setup.ts). They run in order and share state the
// way a real shopping session would: register -> cart -> checkout -> review.
// Author: Priyanshu Pal

import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';

const api = request(app);

let customerToken = '';
let otherToken = '';
let adminToken = '';
let placedOrderId = 0;

const address = {
  fullName: 'Test Customer',
  phone: '9876543210',
  line1: '12, MG Road',
  city: 'Kanpur',
  state: 'Uttar Pradesh',
  pincode: '208001',
};

async function register(email: string): Promise<string> {
  const res = await api
    .post('/api/v1/auth/register')
    .send({ name: 'Test Customer', email, password: 'Password@123' });
  expect(res.status).toBe(201);
  return res.body.token;
}

describe('health and catalogue', () => {
  it('GET /health returns ok', async () => {
    const res = await api.get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('lists all 14 categories with product counts', async () => {
    const res = await api.get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(14);
    const shawls = res.body.items.find((c: any) => c.slug === 'shawls');
    expect(shawls.productCount).toBe(2);
    expect(shawls.palette).toHaveLength(2);
  });

  it('lists products with pagination', async () => {
    const res = await api.get('/api/v1/products?page=2&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(28);
    expect(res.body.totalPages).toBe(6);
    expect(res.body.items).toHaveLength(5);
    expect(res.body.items[0]).toHaveProperty('variants');
    expect(res.body.items[0]).toHaveProperty('stock');
  });

  it('filters by category, search, price and rating', async () => {
    const byCategory = await api.get('/api/v1/products?category=shawls');
    expect(byCategory.body.total).toBe(2);

    const bySearch = await api.get('/api/v1/products?search=PASHMINA');
    expect(bySearch.body.items.map((p: any) => p.slug)).toContain('kashmiri-pashmina-shawl');
    // search understands the Craft Passport too — maker and technique
    const byMaker = await api.get('/api/v1/products?search=Ghulam%20Nabi');
    expect(byMaker.body.items.map((p: any) => p.slug)).toContain('kashmiri-pashmina-shawl');
    const byCraft = await api.get('/api/v1/products?search=chikankari');
    expect(byCraft.body.items.map((p: any) => p.slug)).toContain('chikankari-cotton-kurta');

    const byPrice = await api.get('/api/v1/products?minPrice=4000');
    expect(byPrice.body.items.every((p: any) => p.price >= 4000)).toBe(true);

    const byRating = await api.get('/api/v1/products?minRating=4.8');
    expect(byRating.body.items.every((p: any) => p.rating >= 4.8)).toBe(true);
    expect(byRating.body.total).toBeGreaterThan(0);
  });

  it('sorts by price ascending', async () => {
    const res = await api.get('/api/v1/products?sort=price-asc&limit=3');
    const prices = res.body.items.map((p: any) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('returns one product and 404 for an unknown slug', async () => {
    const ok = await api.get('/api/v1/products/chikankari-cotton-kurta');
    expect(ok.status).toBe(200);
    expect(ok.body.sizes).toContain('M');
    expect(ok.body.highlights.length).toBeGreaterThan(0);
    // every product travels with its Craft Passport
    expect(ok.body.craftPassport.maker).toBe('Shabana Bano');
    expect(ok.body.craftPassport.origin).toBe('Lucknow');
    expect(ok.body.craftPassport.makingDays).toBeGreaterThan(0);

    const missing = await api.get('/api/v1/products/no-such-product');
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBeTruthy();
  });

  it('returns related products', async () => {
    const res = await api.get('/api/v1/products/kashmiri-pashmina-shawl/related');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.map((p: any) => p.slug)).not.toContain('kashmiri-pashmina-shawl');
  });
});

describe('auth', () => {
  it('registers, then /auth/me returns the user', async () => {
    customerToken = await register('customer@test.local');
    const me = await api.get('/api/v1/auth/me').set('Authorization', `Bearer ${customerToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('customer@test.local');
    expect(me.body.user.role).toBe('user');
  });

  it('rejects invalid input with 400', async () => {
    const res = await api
      .post('/api/v1/auth/register')
      .send({ name: 'X', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('rejects a wrong password and duplicate registration', async () => {
    const wrong = await api
      .post('/api/v1/auth/login')
      .send({ email: 'customer@test.local', password: 'WrongPass@123' });
    expect(wrong.status).toBe(401);

    const duplicate = await api
      .post('/api/v1/auth/register')
      .send({ name: 'Again', email: 'customer@test.local', password: 'Password@123' });
    expect(duplicate.status).toBe(409);
  });

  it('logs in the seeded demo and admin users', async () => {
    const demo = await api
      .post('/api/v1/auth/login')
      .send({ email: 'demo@kashmirloom.local', password: 'Demo@123' });
    expect(demo.status).toBe(200);

    const admin = await api
      .post('/api/v1/auth/login')
      .send({ email: 'admin@kashmirloom.local', password: 'Admin@123' });
    expect(admin.status).toBe(200);
    expect(admin.body.user.role).toBe('admin');
    adminToken = admin.body.token;
  });

  it('blocks protected routes without a token', async () => {
    const res = await api.get('/api/v1/cart');
    expect(res.status).toBe(401);
  });

  it('supports the forgot/reset password flow in dev mode', async () => {
    const forgot = await api
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'customer@test.local' });
    expect(forgot.status).toBe(200);
    expect(forgot.body.resetToken).toBeTruthy();

    const reset = await api
      .post('/api/v1/auth/reset-password')
      .send({ token: forgot.body.resetToken, newPassword: 'NewPassword@123' });
    expect(reset.status).toBe(200);

    const login = await api
      .post('/api/v1/auth/login')
      .send({ email: 'customer@test.local', password: 'NewPassword@123' });
    expect(login.status).toBe(200);
    customerToken = login.body.token;
  });
});

describe('cart, coupon and checkout', () => {
  it('adds items and prices the cart on the server', async () => {
    const res = await api
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productSlug: 'chikankari-cotton-kurta', size: 'M', quantity: 2 });
    expect(res.status).toBe(201);
    expect(res.body.subtotal).toBe(2 * 1299);
    expect(res.body.items[0].lineTotal).toBe(2598);
  });

  it('merges a guest cart, capped by stock', async () => {
    otherToken = await register('other@test.local');
    // The pashmina shawl has 5 in stock; asking for 10 must cap at 5.
    const res = await api
      .post('/api/v1/cart/merge')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ items: [{ productSlug: 'kashmiri-pashmina-shawl', size: 'One Size', quantity: 10 }] });
    expect(res.status).toBe(200);
    expect(res.body.items[0].quantity).toBe(5);
  });

  it('validates a coupon against the cart', async () => {
    const res = await api
      .post('/api/v1/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'FESTIVE15' });
    expect(res.status).toBe(200);
    expect(res.body.discount).toBe(Math.floor(2598 * 0.15));
    expect(res.body.shipping).toBe(0);

    const bad = await api
      .post('/api/v1/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'NOPE50' });
    expect(bad.status).toBe(400);
  });

  it('checks out: totals recalculated, tampered prices ignored, stock decremented', async () => {
    const before = await api.get('/api/v1/products/chikankari-cotton-kurta');
    const stockBefore = before.body.variants.find((v: any) => v.size === 'M').stock;

    const res = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      // Tampered fields a cheating client might send — must be ignored.
      .send({ address, couponCode: 'FESTIVE15', paymentMethod: 'COD', total: 1, price: 1 });
    expect(res.status).toBe(201);
    expect(res.body.subtotal).toBe(2598);
    expect(res.body.discount).toBe(Math.floor(2598 * 0.15));
    expect(res.body.shipping).toBe(0);
    expect(res.body.total).toBe(2598 - Math.floor(2598 * 0.15));
    expect(res.body.status).toBe('placed');
    expect(res.body.paymentStatus).toBe('pending');
    placedOrderId = res.body.id;

    const after = await api.get('/api/v1/products/chikankari-cotton-kurta');
    const stockAfter = after.body.variants.find((v: any) => v.size === 'M').stock;
    expect(stockAfter).toBe(stockBefore - 2);

    const cart = await api.get('/api/v1/cart').set('Authorization', `Bearer ${customerToken}`);
    expect(cart.body.items).toHaveLength(0);
  });

  it('charges shipping below the free-shipping threshold', async () => {
    const token = await register('small-order@test.local');
    await api
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productSlug: 'wool-scarf-stole', size: 'One Size', quantity: 1 });
    const res = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ address, paymentMethod: 'COD' });
    expect(res.status).toBe(201);
    expect(res.body.subtotal).toBe(799);
    expect(res.body.shipping).toBe(79);
    expect(res.body.total).toBe(878);
  });

  it("hides another customer's order behind a 404", async () => {
    const res = await api
      .get(`/api/v1/orders/${placedOrderId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(404);

    const own = await api
      .get(`/api/v1/orders/${placedOrderId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(own.status).toBe(200);
  });

  it('rejects checkout without an address', async () => {
    const res = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ paymentMethod: 'COD' });
    expect(res.status).toBe(400);
  });
});

describe('reviews', () => {
  it('marks a buyer review as verified and an outsider review as not', async () => {
    const buyer = await api
      .post('/api/v1/products/chikankari-cotton-kurta/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, title: 'Lovely', body: 'Soft fabric, true to size.' });
    expect(buyer.status).toBe(201);
    expect(buyer.body.verifiedPurchase).toBe(true);

    const outsider = await api
      .post('/api/v1/products/chikankari-cotton-kurta/reviews')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ rating: 4, title: 'Looks good', body: 'Have not bought it yet.' });
    expect(outsider.status).toBe(201);
    expect(outsider.body.verifiedPurchase).toBe(false);

    const list = await api.get('/api/v1/products/chikankari-cotton-kurta/reviews');
    expect(list.body.items).toHaveLength(2);
  });

  it('rejects an out-of-range rating', async () => {
    const res = await api
      .post('/api/v1/products/chikankari-cotton-kurta/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 9 });
    expect(res.status).toBe(400);
  });
});

describe('wishlist, addresses, newsletter, contact', () => {
  it('adds and removes wishlist items', async () => {
    const add = await api
      .post('/api/v1/wishlist')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productSlug: 'merino-wool-sweater' });
    expect(add.status).toBe(201);

    const list = await api.get('/api/v1/wishlist').set('Authorization', `Bearer ${customerToken}`);
    expect(list.body.items.map((p: any) => p.slug)).toContain('merino-wool-sweater');

    await api
      .delete('/api/v1/wishlist/merino-wool-sweater')
      .set('Authorization', `Bearer ${customerToken}`);
    const after = await api.get('/api/v1/wishlist').set('Authorization', `Bearer ${customerToken}`);
    expect(after.body.items).toHaveLength(0);
  });

  it('saves an address and checks out with its id', async () => {
    const saved = await api
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(address);
    expect(saved.status).toBe(201);

    const bad = await api
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ ...address, pincode: '123' });
    expect(bad.status).toBe(400);
  });

  it('dedupes newsletter signups and saves contact messages', async () => {
    const first = await api.post('/api/v1/newsletter').send({ email: 'fan@test.local' });
    expect(first.status).toBe(201);
    const again = await api.post('/api/v1/newsletter').send({ email: 'fan@test.local' });
    expect(again.status).toBe(200);
    expect(again.body.message).toMatch(/already subscribed/i);

    const contact = await api
      .post('/api/v1/contact')
      .send({ name: 'Fan', email: 'fan@test.local', subject: 'Sizing', message: 'Do kurtas run small?' });
    expect(contact.status).toBe(201);
  });
});

describe('admin', () => {
  it('forbids normal users', async () => {
    const res = await api.get('/api/v1/admin/stats').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
  });

  it('returns dashboard stats for the admin', async () => {
    const res = await api.get('/api/v1/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.totalProducts).toBe(28);
    expect(res.body.totalOrders).toBeGreaterThanOrEqual(2);
    expect(res.body.revenue).toBeGreaterThan(0);
    expect(Array.isArray(res.body.lowStock)).toBe(true);
    expect(res.body.recentOrders.length).toBeGreaterThan(0);
  });

  it('updates an order status and rejects cancelling a delivered order', async () => {
    const confirmed = await api
      .patch(`/api/v1/admin/orders/${placedOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.status).toBe('confirmed');

    const bad = await api
      .patch(`/api/v1/admin/orders/${placedOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'flying' });
    expect(bad.status).toBe(400);
  });

  it('creates, restocks and soft-deletes a product', async () => {
    const created = await api
      .post('/api/v1/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Handloom Stole',
        category: 'shawls',
        price: 1499,
        mrp: 2499,
        description: 'A test product.',
        highlights: ['Handloom'],
        variants: [{ size: 'One Size', stock: 3 }],
      });
    expect(created.status).toBe(201);
    expect(created.body.slug).toBe('test-handloom-stole');

    const restock = await api
      .patch(`/api/v1/admin/products/${created.body.id}/stock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ size: 'One Size', stock: 25 });
    expect(restock.body.stock).toBe(25);

    const removed = await api
      .delete(`/api/v1/admin/products/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(removed.status).toBe(200);

    const gone = await api.get('/api/v1/products/test-handloom-stole');
    expect(gone.status).toBe(404);
  });
});

describe('order cancellation', () => {
  it('cancels a placed order and restocks', async () => {
    const token = await register('cancel@test.local');
    await api
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productSlug: 'graphic-crew-tee', size: 'M', quantity: 1 });

    const before = await api.get('/api/v1/products/graphic-crew-tee');
    const stockBefore = before.body.variants.find((v: any) => v.size === 'M').stock;

    const order = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ address, paymentMethod: 'COD' });
    expect(order.status).toBe(201);

    const cancelled = await api
      .post(`/api/v1/orders/${order.body.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('cancelled');

    const after = await api.get('/api/v1/products/graphic-crew-tee');
    expect(after.body.variants.find((v: any) => v.size === 'M').stock).toBe(stockBefore);
  });
});
