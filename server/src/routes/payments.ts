// Payment endpoints: config (frontend ko key id + online on/off),
// signature verify, retry, aur Razorpay webhook.
// Asli order banana orders.ts me hota hai; yahan sirf paise wala
// hissa hai taaki dono alag-alag test ho sakein.
// Author: Priyanshu Pal

import { createHash } from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { razorpay } from '../config';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';
import { serializeOrder } from '../utils/serialize';
import {
  createRazorpayOrder,
  ONLINE_METHODS,
  requireRazorpay,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../utils/razorpay';

export const paymentRouter = Router();

// Frontend checkout isi se jaanta hai ki online options chalenge
// ya "setup ho raha hai" dikhana hai. Key id public hoti hai,
// secret kabhi bahar nahi jaata.
paymentRouter.get('/config', (req, res) => {
  res.json({
    onlineEnabled: razorpay.enabled,
    provider: 'razorpay',
    keyId: razorpay.enabled ? razorpay.keyId : null,
    methods: [...ONLINE_METHODS, 'COD'],
  });
});

const verifySchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(100),
  razorpay_payment_id: z.string().trim().min(1).max(100),
  razorpay_signature: z.string().trim().min(1).max(200),
});

// Checkout band hone ke baad browser ye bhejta hai. Signature sahi
// ho tabhi order paid hota hai — browser ke kehne par kabhi nahi.
paymentRouter.post(
  '/verify',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = verifySchema.parse(req.body);
    requireRazorpay();

    const order = await prisma.order.findFirst({
      where: { razorpayOrderId: body.razorpay_order_id, userId: req.user!.id },
      include: { items: true },
    });
    if (!order) throw new ApiError(404, 'Order not found');

    // Dobara verify aaye (refresh, double click) to wahi jawab —
    // paid order dobara process nahi hota.
    if (order.paymentStatus === 'paid' && order.razorpayPaymentId === body.razorpay_payment_id) {
      res.json({ verified: true, order: serializeOrder(order) });
      return;
    }

    const ok = verifyPaymentSignature(
      body.razorpay_order_id,
      body.razorpay_payment_id,
      body.razorpay_signature,
    );
    if (!ok) {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'failed' },
      });
      throw new ApiError(400, 'We could not verify this payment. If money was taken, your bank will return it on its own; you can try again from the order page.');
    }

    const paid = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'paid',
        razorpayPaymentId: body.razorpay_payment_id,
        paidAt: new Date(),
        status: order.status === 'placed' ? 'confirmed' : order.status,
      },
      include: { items: true },
    });
    res.json({ verified: true, order: serializeOrder(paid) });
  }),
);

// Unpaid online order ke liye naya Razorpay order — amount phir se
// hamare order total se, browser se kabhi nahi.
paymentRouter.post(
  '/orders/:id/retry',
  requireAuth,
  asyncHandler(async (req, res) => {
    requireRazorpay();
    const order = await prisma.order.findFirst({
      where: { id: Number(req.params.id), userId: req.user!.id },
    });
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.paymentStatus === 'paid') throw new ApiError(400, 'This order is already paid');
    if (order.status === 'cancelled') throw new ApiError(400, 'A cancelled order cannot be paid for');
    if (order.paymentMethod === 'COD') throw new ApiError(400, 'Cash on Delivery orders are paid at your door');

    const razorpayOrder = await createRazorpayOrder(order.id, order.total);
    await prisma.order.update({
      where: { id: order.id },
      data: {
        razorpayOrderId: razorpayOrder.id,
        paymentProvider: 'razorpay',
        paymentStatus: 'pending',
      },
    });
    res.json({
      payment: {
        provider: 'razorpay',
        keyId: razorpay.keyId,
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        method: order.paymentMethod,
      },
    });
  }),
);

// Razorpay webhook: payment.captured / payment.failed. Raw body
// app.ts me is route ke liye alag se rakha hai, kyunki signature
// asli bytes par banta hai. Event id unique hai — Razorpay retry
// kare to dusri baar kuch nahi hota, bas 200 mil jaata hai.
paymentRouter.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body ?? {}));
    const signature = String(req.headers['x-razorpay-signature'] || '');
    if (!verifyWebhookSignature(rawBody, signature)) {
      throw new ApiError(400, 'Invalid webhook signature');
    }

    const payload = JSON.parse(rawBody.toString('utf8')) as {
      event?: string;
      payload?: { payment?: { entity?: Record<string, unknown> } };
    };
    const eventType = String(payload.event || 'unknown');
    const payment = payload.payload?.payment?.entity ?? {};
    const razorpayOrderId = String(payment['order_id'] || '');
    const paymentId = String(payment['id'] || '');
    const amountPaise = Number(payment['amount'] || 0);

    const order = razorpayOrderId
      ? await prisma.order.findFirst({ where: { razorpayOrderId } })
      : null;

    const eventId =
      String(req.headers['x-razorpay-event-id'] || '') ||
      createHash('sha256').update(rawBody).digest('hex');

    try {
      await prisma.paymentEvent.create({
        data: { eventId, type: eventType, orderId: order?.id ?? null },
      });
    } catch {
      // Unique eventId takraya matlab ye delivery pehle aa chuki hai.
      res.json({ received: true, duplicate: true });
      return;
    }

    if (order && eventType === 'payment.captured') {
      // Amount bhi match hona chahiye — sirf id milna kaafi nahi.
      if (amountPaise === order.total * 100 && order.paymentStatus !== 'paid') {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: 'paid',
            razorpayPaymentId: paymentId || order.razorpayPaymentId,
            paidAt: new Date(),
            status: order.status === 'placed' ? 'confirmed' : order.status,
          },
        });
      }
    } else if (order && eventType === 'payment.failed' && order.paymentStatus !== 'paid') {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'failed' },
      });
    }

    res.json({ received: true });
  }),
);
