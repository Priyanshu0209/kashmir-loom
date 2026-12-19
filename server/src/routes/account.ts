// Wishlist and saved addresses — both strictly scoped to the logged-in user.
// Author: Priyanshu Pal

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';
import { productInclude, serializeProduct } from '../utils/serialize';

export const wishlistRouter = Router();
wishlistRouter.use(requireAuth);

wishlistRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user!.id, product: { isActive: true } },
      orderBy: { id: 'desc' },
      include: { product: { include: productInclude } },
    });
    res.json({ items: items.map((item) => serializeProduct(item.product)) });
  }),
);

const wishlistSchema = z.object({ productSlug: z.string().trim().min(1) });

wishlistRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const { productSlug } = wishlistSchema.parse(req.body);
    const product = await prisma.product.findFirst({ where: { slug: productSlug, isActive: true } });
    if (!product) throw new ApiError(404, 'Product not found');

    // Upsert makes "add" idempotent: double-tapping the heart is harmless.
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: req.user!.id, productId: product.id } },
      create: { userId: req.user!.id, productId: product.id },
      update: {},
    });
    res.status(201).json({ message: 'Added to wishlist' });
  }),
);

wishlistRouter.delete(
  '/:slug',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({ where: { slug: req.params.slug } });
    if (product) {
      await prisma.wishlistItem.deleteMany({
        where: { userId: req.user!.id, productId: product.id },
      });
    }
    res.json({ message: 'Removed from wishlist' });
  }),
);

// ---------------------------------------------------------------- addresses

export const addressRouter = Router();
addressRouter.use(requireAuth);

export const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
});

addressRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: { id: 'desc' },
    });
    res.json({ items });
  }),
);

addressRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = addressSchema.parse(req.body);
    const address = await prisma.address.create({ data: { ...data, userId: req.user!.id } });
    res.status(201).json(address);
  }),
);

addressRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = addressSchema.partial().parse(req.body);
    const existing = await prisma.address.findFirst({
      where: { id: Number(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new ApiError(404, 'Address not found');

    const address = await prisma.address.update({ where: { id: existing.id }, data });
    res.json(address);
  }),
);

addressRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await prisma.address.deleteMany({
      where: { id: Number(req.params.id), userId: req.user!.id },
    });
    if (deleted.count === 0) throw new ApiError(404, 'Address not found');
    res.json({ message: 'Address deleted' });
  }),
);
