// Razorpay integration, bina SDK ke — Orders API ek simple HTTPS
// call hai aur signature check HMAC hai, iske liye poora package
// kheenchne ki zaroorat nahi. Keys sirf env se aati hain
// (config.razorpay), code me kahin nahi likhi.
// Author: Priyanshu Pal

import { createHmac, timingSafeEqual } from 'crypto';
import { razorpay } from '../config';
import { ApiError } from '../middleware/error';

export const ONLINE_METHODS = ['UPI', 'CARD', 'NETBANKING', 'WALLET'] as const;
export type OnlineMethod = (typeof ONLINE_METHODS)[number];

export function isOnlineMethod(method: string): method is OnlineMethod {
  return (ONLINE_METHODS as readonly string[]).includes(method);
}

/** Keys na hon to saaf mana karo — jhoothi success kabhi nahi. */
export function requireRazorpay(): void {
  if (!razorpay.enabled) {
    throw new ApiError(
      503,
      'Online payment abhi setup ho raha hai. Abhi ke liye Cash on Delivery chuno — paise ghar par dena.',
    );
  }
}

export interface RazorpayOrder {
  id: string;
  amount: number; // paise me
  currency: string;
  status: string;
}

/**
 * Razorpay order banao. Amount hamesha hamare order ke total se
 * aata hai (server-side), browser jo bhi bheje use ignore karte hain.
 */
export async function createRazorpayOrder(orderId: number, totalRupees: number): Promise<RazorpayOrder> {
  requireRazorpay();
  const auth = Buffer.from(`${razorpay.keyId}:${razorpay.keySecret}`).toString('base64');
  let response: Response;
  try {
    response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: totalRupees * 100, // Razorpay paise me leta hai
        currency: 'INR',
        receipt: `kashmir-loom-order-${orderId}`,
        notes: { orderId: String(orderId), store: 'Kashmir Loom' },
      }),
    });
  } catch {
    throw new ApiError(502, 'We could not reach the payment service. Your order is saved — try again, or choose Cash on Delivery.');
  }
  if (!response.ok) {
    // Razorpay ka error body log me bhi nahi — usme account details
    // ho sakti hain. Customer ko seedha sach batao.
    throw new ApiError(502, 'The payment could not be started. Your order is saved — try again, or choose Cash on Delivery.');
  }
  const body = (await response.json()) as RazorpayOrder;
  return body;
}

function hmacHex(secret: string, payload: string | Buffer): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Checkout ke baad Razorpay jo signature deta hai, use verify karo:
 * HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, secret).
 * Ye pass hue bina order kabhi "paid" nahi hota.
 */
export function verifyPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
): boolean {
  if (!razorpay.keySecret || !signature) return false;
  const expected = hmacHex(razorpay.keySecret, `${razorpayOrderId}|${razorpayPaymentId}`);
  return safeEqualHex(expected, signature);
}

/** Webhook signature raw body par banta hai — parsed JSON par nahi. */
export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  if (!razorpay.webhookSecret || !signature) return false;
  return safeEqualHex(hmacHex(razorpay.webhookSecret, rawBody), signature);
}
