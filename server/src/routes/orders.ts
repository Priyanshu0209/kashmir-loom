// Coupons and checkout. The important rule of this file: prices are always
// read from the database here on the server. Anything price-like sent by
// the browser is ignored, so a tampered request cannot change what an
// order costs.
// Author: Priyanshu Pal

import { Router } from 'express';
import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { shippingFor } from '../config';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';
import { cartSubtotal, getCartItems } from '../utils/cart';
import { serializeOrder } from '../utils/serialize';
import { addressSchema } from './account';

// Check a coupon against a subtotal. Shared by /coupons/validate (preview)
// and checkout (final), so both always agree.
export async function applyCoupon(
  code: string,
  subtotal: number,
  // Checkout passes its transaction client here. Reading through the
  // global client instead would queue behind the open transaction on
  // SQLite's single connection and stall until the timeout.
  client: PrismaClient | Prisma.TransactionClient = prisma,
) {
  const coupon = await client.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon || !coupon.active) throw new ApiError(400, 'This coupon code is not valid');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    throw new ApiError(400, 'This coupon has expired');
  }
  if (subtotal < coupon.minSubtotal) {
    throw new ApiError(400, `This coupon needs a minimum order of ₹${coupon.minSubtotal}`);
  }
  const discount = Math.floor((subtotal * coupon.percentOff) / 100);
  return { coupon, discount };
}

export const couponRouter = Router();
couponRouter.use(requireAuth);

const couponSchema = z.object({ code: z.string().trim().min(1).max(30) });

couponRouter.post(
  '/validate',
  asyncHandler(async (req, res) => {
    const { code } = couponSchema.parse(req.body);
    const items = await getCartItems(req.user!.id);
    if (items.length === 0) throw new ApiError(400, 'Your cart is empty');

    const subtotal = cartSubtotal(items);
    const { coupon, discount } = await applyCoupon(code, subtotal);
    const shipping = shippingFor(subtotal - discount);
    res.json({
      valid: true,
      code: coupon.code,
      percentOff: coupon.percentOff,
      discount,
      // Same amount under the name the frontend reads.
      discountAmount: discount,
      subtotal,
      shipping,
      total: subtotal - discount + shipping,
    });
  }),
);

// ------------------------------------------------------------------- orders

export const orderRouter = Router();
orderRouter.use(requireAuth);

const checkoutSchema = z
  .object({
    addressId: z.number().int().positive().optional(),
    address: addressSchema.optional(),
    couponCode: z.string().trim().max(30).optional(),
    // Only cash on delivery for now; the field exists so online payment
    // can be added later without changing the API shape.
    paymentMethod: z.literal('COD').default('COD'),
  })
  .refine((data) => data.addressId !== undefined || data.address !== undefined, {
    message: 'Please choose a saved address or enter a delivery address',
  });

orderRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = checkoutSchema.parse(req.body);
    const userId = req.user!.id;

    // Resolve the delivery address: a saved one (must belong to this user)
    // or the inline address from the checkout form.
    let shipAddress: z.infer<typeof addressSchema>;
    let addressId: number | null = null;
    if (body.addressId !== undefined) {
      const saved = await prisma.address.findFirst({ where: { id: body.addressId, userId } });
      if (!saved) throw new ApiError(404, 'Address not found');
      addressId = saved.id;
      shipAddress = saved;
    } else {
      shipAddress = body.address!;
    }

    // One transaction for the whole checkout: re-read the cart, verify
    // stock, decrement it, create the order and clear the cart. If any
    // step fails, nothing is half-applied.
    const order = await prisma.$transaction(async (tx) => {
      const items = await tx.cartItem.findMany({
        where: { userId },
        include: { variant: { include: { product: true } } },
      });
      if (items.length === 0) throw new ApiError(400, 'Your cart is empty');

      for (const item of items) {
        if (!item.variant.product.isActive) {
          throw new ApiError(400, `"${item.variant.product.name}" is no longer available`);
        }
        if (item.quantity > item.variant.stock) {
          throw new ApiError(
            400,
            `Only ${item.variant.stock} left of "${item.variant.product.name}" (${item.variant.size})`,
          );
        }
      }

      const subtotal = items.reduce(
        (sum, item) => sum + item.variant.product.price * item.quantity,
        0,
      );
      let discount = 0;
      let couponCode: string | null = null;
      if (body.couponCode) {
        // Re-validated inside the transaction against the real subtotal.
        const applied = await applyCoupon(body.couponCode, subtotal, tx);
        discount = applied.discount;
        couponCode = applied.coupon.code;
      }
      const shipping = shippingFor(subtotal - discount);
      const total = subtotal - discount + shipping;

      for (const item of items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      const created = await tx.order.create({
        data: {
          userId,
          addressId,
          status: 'placed',
          paymentMethod: body.paymentMethod,
          paymentStatus: 'pending',
          subtotal,
          discount,
          shipping,
          total,
          couponCode,
          shipFullName: shipAddress.fullName,
          shipPhone: shipAddress.phone,
          shipLine1: shipAddress.line1,
          shipLine2: shipAddress.line2 || '',
          shipCity: shipAddress.city,
          shipState: shipAddress.state,
          shipPincode: shipAddress.pincode,
          items: {
            create: items.map((item) => ({
              productId: item.variant.product.id,
              variantId: item.variantId,
              productName: item.variant.product.name,
              size: item.variant.size,
              unitPrice: item.variant.product.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({ where: { userId } });
      return created;
    }, { maxWait: 20000, timeout: 20000 });

    res.status(201).json(serializeOrder(order));
  }),
);

orderRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      orderBy: { id: 'desc' },
      include: { items: true },
      take: 100,
    });
    res.json({ items: orders.map(serializeOrder) });
  }),
);

orderRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: Number(req.params.id) },
      include: { items: true },
    });
    // Another customer's order returns 404, not 403 — order ids should not
    // be probe-able to learn which ones exist.
    if (!order || (order.userId !== req.user!.id && req.user!.role !== 'admin')) {
      throw new ApiError(404, 'Order not found');
    }
    res.json(serializeOrder(order));
  }),
);

orderRouter.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({
        where: { id: Number(req.params.id), userId: req.user!.id },
        include: { items: true },
      });
      if (!existing) throw new ApiError(404, 'Order not found');
      if (existing.status !== 'placed' && existing.status !== 'confirmed') {
        throw new ApiError(400, `An order that is ${existing.status} cannot be cancelled`);
      }

      // Put the stock back, then mark cancelled — same transaction.
      for (const item of existing.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      return tx.order.update({
        where: { id: existing.id },
        data: { status: 'cancelled', paymentStatus: 'cancelled' },
        include: { items: true },
      });
    }, { maxWait: 20000, timeout: 20000 });

    res.json(serializeOrder(order));
  }),
);
