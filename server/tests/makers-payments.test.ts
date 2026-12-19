// Makers API + Razorpay payment flow ke tests. Razorpay ki asli API
// ko fetch stub se badla hai — signature, amount aur webhook ka
// hisaab asli code se hi check hota hai, sirf network nakli hai.
// Author: Priyanshu Pal

import { createHmac } from 'crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/db';

const api = request(app);

const KEY_ID = 'rzp_test_dummykey';
const KEY_SECRET = 'test-key-secret';
const WEBHOOK_SECRET = 'test-webhook-secret';

const address = {
  fullName: 'Payment Tester',
  phone: '9876543210',
  line1: '12, MG Road',
  city: 'Kanpur',
  state: 'Uttar Pradesh',
  pincode: '208001',
};

async function register(email: string): Promise<string> {
  const res = await api
    .post('/api/v1/auth/register')
    .send({ name: 'Payment Tester', email, password: 'Password@123' });
  expect(res.status).toBe(201);
  return res.body.token;
}

async function addShawl(token: string): Promise<void> {
  const res = await api
    .post('/api/v1/cart/items')
    .set('Authorization', `Bearer ${token}`)
    .send({ productSlug: 'kashmiri-pashmina-shawl', size: 'One Size', quantity: 1 });
  expect(res.status).toBe(201);
}

function setRazorpayKeys(on: boolean): void {
  if (on) {
    process.env.RAZORPAY_KEY_ID = KEY_ID;
    process.env.RAZORPAY_KEY_SECRET = KEY_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;
  } else {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
  }
}

afterAll(() => {
  setRazorpayKeys(false);
  vi.unstubAllGlobals();
});

describe('makers API', () => {
  it('lists makers with dukaan stats', async () => {
    const res = await api.get('/api/v1/makers?limit=48');
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThanOrEqual(20);
    const ghulam = res.body.items.find((m: any) => m.slug === 'ghulam-nabi-dar');
    expect(ghulam).toBeTruthy();
    expect(ghulam.place).toBe('Srinagar');
    expect(ghulam.productCount).toBeGreaterThanOrEqual(1);
    expect(ghulam.slowestDays).toBe(18);
    expect(ghulam.currentlyOnLoom.productSlug).toBe('kashmiri-pashmina-shawl');
    expect(ghulam.yearsExperience).toBeGreaterThan(0);
  });

  it('filters makers by place', async () => {
    const res = await api.get('/api/v1/makers?place=Lucknow');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.items.every((m: any) => m.place === 'Lucknow')).toBe(true);
  });

  it('returns one maker with their products, 404 for unknown', async () => {
    const ok = await api.get('/api/v1/makers/shabana-bano');
    expect(ok.status).toBe(200);
    expect(ok.body.name).toBe('Shabana Bano');
    expect(ok.body.products.map((p: any) => p.slug)).toContain('chikankari-cotton-kurta');
    expect(ok.body.products[0].craftPassport.makerSlug).toBe('shabana-bano');

    const missing = await api.get('/api/v1/makers/no-such-maker');
    expect(missing.status).toBe(404);
  });

  it('lists places for the Safar map', async () => {
    const res = await api.get('/api/v1/places');
    expect(res.status).toBe(200);
    const places = res.body.items.map((p: any) => p.place);
    expect(places).toContain('Srinagar');
    expect(places).toContain('Lucknow');
    const total = res.body.items.reduce((sum: number, p: any) => sum + p.productCount, 0);
    expect(total).toBe(28);
  });

  it('health reports database up', async () => {
    const res = await api.get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('up');
  });
});

describe('online payment (Razorpay)', () => {
  it('config says online is off when keys are absent', async () => {
    setRazorpayKeys(false);
    const res = await api.get('/api/v1/payments/config');
    expect(res.status).toBe(200);
    expect(res.body.onlineEnabled).toBe(false);
    expect(res.body.keyId).toBeNull();
    expect(res.body.methods).toContain('UPI');
    expect(res.body.methods).toContain('COD');
  });

  it('online checkout without keys fails honestly and keeps the cart', async () => {
    setRazorpayKeys(false);
    const token = await register('nokeys@test.local');
    await addShawl(token);
    const res = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ address, paymentMethod: 'UPI', total: 1 }); // tampered total bhi bheja
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/set up|Cash on Delivery/);

    const cart = await api.get('/api/v1/cart').set('Authorization', `Bearer ${token}`);
    expect(cart.body.items).toHaveLength(1); // cart gaya nahi
    const orders = await api.get('/api/v1/orders').set('Authorization', `Bearer ${token}`);
    expect(orders.body.total).toBe(0); // aadha order bhi nahi bana
  });

  it('COD still works exactly as before', async () => {
    const token = await register('cod@test.local');
    await addShawl(token);
    const res = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ address, paymentMethod: 'COD', total: 1 });
    expect(res.status).toBe(201);
    expect(res.body.paymentMethod).toBe('COD');
    expect(res.body.paymentStatus).toBe('pending');
    expect(res.body.total).toBe(4499); // server ka total, browser ka ₹1 nahi
  });

  it('creates a Razorpay order with server amount, verifies signature, rejects bad signature', async () => {
    setRazorpayKeys(true);
    const fetchStub = vi.fn(async (url: string, init: any) => {
      expect(String(url)).toContain('api.razorpay.com/v1/orders');
      const sent = JSON.parse(init.body);
      // amount paise me, hamare total se — tampered ₹1 kahin nahi
      expect(sent.amount).toBe(4499 * 100);
      expect(sent.currency).toBe('INR');
      return {
        ok: true,
        json: async () => ({ id: 'order_test123', amount: sent.amount, currency: 'INR', status: 'created' }),
      } as Response;
    });
    vi.stubGlobal('fetch', fetchStub);

    const token = await register('online@test.local');
    await addShawl(token);
    const placed = await api
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ address, paymentMethod: 'UPI', total: 1, amount: 100 });
    expect(placed.status).toBe(201);
    expect(placed.body.total).toBe(4499);
    expect(placed.body.paymentStatus).toBe('pending');
    expect(placed.body.payment.razorpayOrderId).toBe('order_test123');
    expect(placed.body.payment.keyId).toBe(KEY_ID);
    expect(placed.body.payment.amount).toBe(4499 * 100);

    // galat signature — paid nahi hona chahiye
    const bad = await api
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test123',
        razorpay_payment_id: 'pay_test123',
        razorpay_signature: 'deadbeef'.repeat(8),
      });
    expect(bad.status).toBe(400);
    let order = await prisma.order.findUniqueOrThrow({ where: { id: placed.body.id } });
    expect(order.paymentStatus).toBe('failed');

    // sahi signature — HMAC(order_id|payment_id, secret)
    const signature = createHmac('sha256', KEY_SECRET)
      .update('order_test123|pay_test123')
      .digest('hex');
    const good = await api
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test123',
        razorpay_payment_id: 'pay_test123',
        razorpay_signature: signature,
      });
    expect(good.status).toBe(200);
    expect(good.body.verified).toBe(true);
    expect(good.body.order.paymentStatus).toBe('paid');

    // dobara verify = wahi jawab, koi gadbad nahi
    const again = await api
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test123',
        razorpay_payment_id: 'pay_test123',
        razorpay_signature: signature,
      });
    expect(again.status).toBe(200);
    order = await prisma.order.findUniqueOrThrow({ where: { id: placed.body.id } });
    expect(order.paymentStatus).toBe('paid');
    expect(order.paidAt).toBeTruthy();

    vi.unstubAllGlobals();
  });

  it('webhook marks paid once; duplicate delivery is a no-op; bad signature rejected', async () => {
    setRazorpayKeys(true);
    // ek unpaid online order seedha DB me, jaise checkout ke baad hota hai
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'online@test.local' } });
    const order = await prisma.order.create({
      data: {
        userId: user.id,
        status: 'placed',
        paymentMethod: 'CARD',
        paymentStatus: 'pending',
        paymentProvider: 'razorpay',
        razorpayOrderId: 'order_webhook1',
        subtotal: 1299,
        total: 1299,
        shipFullName: address.fullName,
        shipPhone: address.phone,
        shipLine1: address.line1,
        shipCity: address.city,
        shipState: address.state,
        shipPincode: address.pincode,
      },
    });

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_webhook1', order_id: 'order_webhook1', amount: 1299 * 100 } } },
    });
    const signature = createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');

    const badSig = await api
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'wrong')
      .set('x-razorpay-event-id', 'evt_bad')
      .send(payload);
    expect(badSig.status).toBe(400);

    const first = await api
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signature)
      .set('x-razorpay-event-id', 'evt_capture_1')
      .send(payload);
    expect(first.status).toBe(200);
    expect(first.body.received).toBe(true);

    const second = await api
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signature)
      .set('x-razorpay-event-id', 'evt_capture_1')
      .send(payload);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);

    const saved = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(saved.paymentStatus).toBe('paid');
    expect(saved.razorpayPaymentId).toBe('pay_webhook1');
    const events = await prisma.paymentEvent.count({ where: { eventId: 'evt_capture_1' } });
    expect(events).toBe(1);
  });

  it('retry gives a fresh Razorpay order for an unpaid order, refuses paid/COD', async () => {
    setRazorpayKeys(true);
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 'order_retry1', amount: 1299 * 100, currency: 'INR', status: 'created' }),
    }) as Response));

    const tokenRes = await api
      .post('/api/v1/auth/login')
      .send({ email: 'online@test.local', password: 'Password@123' });
    const token = tokenRes.body.token;

    const unpaid = await prisma.order.findFirstOrThrow({
      where: { razorpayOrderId: 'order_webhook1' },
    });
    // webhook wala paid ho chuka hai — retry mana hona chahiye
    const paidRetry = await api
      .post(`/api/v1/payments/orders/${unpaid.id}/retry`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(paidRetry.status).toBe(400);

    // naya unpaid order bana kar retry check karo
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'online@test.local' } });
    const fresh = await prisma.order.create({
      data: {
        userId: user.id, status: 'placed', paymentMethod: 'UPI',
        paymentStatus: 'failed', paymentProvider: 'razorpay',
        subtotal: 1299, total: 1299,
        shipFullName: address.fullName, shipPhone: address.phone,
        shipLine1: address.line1, shipCity: address.city,
        shipState: address.state, shipPincode: address.pincode,
      },
    });
    const retry = await api
      .post(`/api/v1/payments/orders/${fresh.id}/retry`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 1 });
    expect(retry.status).toBe(200);
    expect(retry.body.payment.razorpayOrderId).toBe('order_retry1');
    expect(retry.body.payment.amount).toBe(1299 * 100);

    // dusre ka order retry nahi hoga
    const otherToken = await register('stranger@test.local');
    const stolen = await api
      .post(`/api/v1/payments/orders/${fresh.id}/retry`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({});
    expect(stolen.status).toBe(404);

    vi.unstubAllGlobals();
  });
});
