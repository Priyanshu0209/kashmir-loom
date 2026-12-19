// Shopping cart for logged-in users. Guests keep their cart in the browser
// and POST it to /cart/merge right after login.
// Author: Priyanshu Pal

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';
import { addToCart, findVariant, getCartItems, serializeCart } from '../utils/cart';

export const cartRouter = Router();
cartRouter.use(requireAuth);

const addItemSchema = z.object({
  productSlug: z.string().trim().min(1),
  size: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
});

cartRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(serializeCart(await getCartItems(req.user!.id)));
  }),
);

cartRouter.post(
  '/items',
  asyncHandler(async (req, res) => {
    const { productSlug, size, quantity } = addItemSchema.parse(req.body);
    const { variant } = await findVariant(productSlug, size);
    if (variant.stock <= 0) throw new ApiError(400, 'This size is out of stock');

    await addToCart(req.user!.id, variant.id, variant.stock, quantity);
    res.status(201).json(serializeCart(await getCartItems(req.user!.id)));
  }),
);

const quantitySchema = z.object({
  quantity: z.number().int().min(1).max(10),
});

cartRouter.patch(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { quantity } = quantitySchema.parse(req.body);
    const item = await prisma.cartItem.findFirst({
      where: { id: Number(req.params.id), userId: req.user!.id },
      include: { variant: true },
    });
    if (!item) throw new ApiError(404, 'Cart item not found');
    if (quantity > item.variant.stock) {
      throw new ApiError(400, `Only ${item.variant.stock} left in stock for this size`);
    }

    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    res.json(serializeCart(await getCartItems(req.user!.id)));
  }),
);

cartRouter.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    // Scoped by userId: deleting someone else's item just looks like a 404.
    const deleted = await prisma.cartItem.deleteMany({
      where: { id: Number(req.params.id), userId: req.user!.id },
    });
    if (deleted.count === 0) throw new ApiError(404, 'Cart item not found');
    res.json(serializeCart(await getCartItems(req.user!.id)));
  }),
);

const mergeSchema = z.object({
  items: z.array(addItemSchema).max(50),
});

cartRouter.post(
  '/merge',
  asyncHandler(async (req, res) => {
    const { items } = mergeSchema.parse(req.body);

    // Merge line by line, capping at stock. Unknown products/sizes are
    // skipped rather than failing the whole merge — a stale guest cart
    // should never block login.
    for (const item of items) {
      try {
        const { variant } = await findVariant(item.productSlug, item.size);
        await addToCart(req.user!.id, variant.id, variant.stock, item.quantity);
      } catch (err) {
        if (!(err instanceof ApiError)) throw err;
      }
    }
    res.json(serializeCart(await getCartItems(req.user!.id)));
  }),
);
