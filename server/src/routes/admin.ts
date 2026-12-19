// Admin endpoints: dashboard numbers, order management and product
// management. Every route here needs a logged-in admin account.
// Author: Priyanshu Pal

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';
import {
  buildSearchText,
  productInclude,
  serializeOrder,
  serializeProduct,
  slugify,
} from '../utils/serialize';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [totalOrders, revenue, totalUsers, totalProducts, lowStock, recentOrders] =
      await Promise.all([
        prisma.order.count(),
        // Revenue counts real orders only, not cancelled ones.
        prisma.order.aggregate({
          where: { status: { not: 'cancelled' } },
          _sum: { total: true },
        }),
        prisma.user.count(),
        prisma.product.count({ where: { isActive: true } }),
        prisma.productVariant.findMany({
          where: { stock: { lte: 5 }, product: { isActive: true } },
          orderBy: { stock: 'asc' },
          take: 20,
          include: { product: { select: { name: true, slug: true } } },
        }),
        prisma.order.findMany({
          orderBy: { id: 'desc' },
          take: 5,
          include: { items: { include: { product: { select: { slug: true, image: true } } } } },
        }),
      ]);

    res.json({
      totalOrders,
      revenue: revenue._sum.total || 0,
      totalUsers,
      totalProducts,
      lowStock: lowStock.map((v) => ({
        productSlug: v.product.slug,
        productName: v.product.name,
        size: v.size,
        stock: v.stock,
      })),
      recentOrders: recentOrders.map(serializeOrder),
    });
  }),
);

const adminOrderQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: z.enum(['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']).optional(),
});

adminRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const query = adminOrderQuery.parse(req.query);
    const where = query.status ? { status: query.status } : {};
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { id: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          items: { include: { product: { select: { slug: true, image: true } } } },
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    res.json({
      items: orders.map(serializeOrder),
      total,
      page: query.page,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    });
  }),
);

const statusSchema = z.object({
  status: z.enum(['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']),
});

adminRouter.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = statusSchema.parse(req.body);

    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: Number(req.params.id) },
        include: { items: { include: { product: { select: { slug: true, image: true } } } } },
      });
      if (!existing) throw new ApiError(404, 'Order not found');
      if (existing.status === 'cancelled' || existing.status === 'delivered') {
        throw new ApiError(400, `A ${existing.status} order cannot change status`);
      }
      if (status === 'cancelled' && existing.status === 'shipped') {
        throw new ApiError(400, 'A shipped order cannot be cancelled');
      }

      // Cancelling returns the stock, same as a customer cancellation.
      if (status === 'cancelled') {
        for (const item of existing.items) {
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }

      return tx.order.update({
        where: { id: existing.id },
        data: {
          status,
          // Cash on delivery is collected at the door, so delivery = paid.
          paymentStatus:
            status === 'delivered' && existing.paymentMethod === 'COD'
              ? 'paid'
              : status === 'cancelled' && existing.paymentStatus !== 'paid'
                ? 'cancelled'
                : existing.paymentStatus,
        },
        include: { items: { include: { product: { select: { slug: true, image: true } } } } },
      });
    }, { maxWait: 20000, timeout: 20000 });

    res.json(serializeOrder(order));
  }),
);

// ------------------------------------------------------------- product CRUD

const variantSchema = z.object({
  size: z.string().trim().min(1).max(30),
  stock: z.number().int().min(0).max(100000),
});

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().max(150).optional(),
  category: z.string().trim().min(1), // category slug, e.g. "shawls"
  price: z.number().int().positive(),
  mrp: z.number().int().positive(),
  image: z.string().trim().max(1000).optional().default(''),
  palette: z.tuple([z.string(), z.string()]).optional(),
  description: z.string().trim().max(5000).optional().default(''),
  // Craft Passport fields — optional on create, editable later.
  maker: z.string().trim().max(120).optional().default(''),
  craft: z.string().trim().max(160).optional().default(''),
  origin: z.string().trim().max(120).optional().default(''),
  makingDays: z.number().int().min(0).max(365).optional().default(0),
  highlights: z.array(z.string().trim().max(200)).max(10).optional().default([]),
  isNew: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  variants: z.array(variantSchema).min(1).max(20),
});

// Product par maker ka naam aaye to Maker record bhi banao/jodo,
// taaki admin se naya product daalne par dukaan apne aap ban jaye.
async function upsertMaker(maker: string, craft: string, origin: string) {
  if (!maker.trim()) return null;
  const slug = slugify(maker);
  return prisma.maker.upsert({
    where: { slug },
    create: {
      slug,
      name: maker,
      craft,
      place: origin,
      bio: `${maker} is from ${origin} and works at ${craft.toLowerCase()}.`,
      note: `from ${origin}, made by hand`,
    },
    update: { craft: craft || undefined, place: origin || undefined },
  });
}

async function findCategoryOr400(slug: string) {
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) throw new ApiError(400, `Unknown category "${slug}"`);
  return category;
}

// Slugs must be unique; append -2, -3, ... until one is free.
async function uniqueSlug(base: string, ignoreProductId?: number): Promise<string> {
  let slug = base || 'product';
  for (let n = 2; ; n++) {
    const clash = await prisma.product.findUnique({ where: { slug } });
    if (!clash || clash.id === ignoreProductId) return slug;
    slug = `${base}-${n}`;
  }
}

adminRouter.post(
  '/products',
  asyncHandler(async (req, res) => {
    const data = productSchema.parse(req.body);
    const category = await findCategoryOr400(data.category);
    const slug = await uniqueSlug(slugify(data.slug || data.name));
    const maker = await upsertMaker(data.maker, data.craft, data.origin);

    const product = await prisma.product.create({
      data: {
        slug,
        name: data.name,
        categoryId: category.id,
        price: data.price,
        mrp: data.mrp,
        image: data.image,
        paletteFrom: data.palette?.[0] || '#333333',
        paletteTo: data.palette?.[1] || '#777777',
        description: data.description,
        makerId: maker?.id ?? null,
        makerName: data.maker,
        craftTechnique: data.craft,
        originPlace: data.origin,
        makingDays: data.makingDays,
        highlights: data.highlights.join('|'),
        searchText: buildSearchText(data.name, category.name, data.description, data),
        isNew: data.isNew,
        isTrending: data.isTrending,
        variants: { create: data.variants },
      },
      include: productInclude,
    });
    res.status(201).json(serializeProduct(product));
  }),
);

adminRouter.patch(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const data = productSchema.partial().parse(req.body);
    const existing = await prisma.product.findUnique({
      where: { id: Number(req.params.id) },
      include: { category: true },
    });
    if (!existing) throw new ApiError(404, 'Product not found');

    const category = data.category ? await findCategoryOr400(data.category) : existing.category;
    const maker =
      data.maker !== undefined
        ? await upsertMaker(data.maker, data.craft ?? existing.craftTechnique, data.origin ?? existing.originPlace)
        : null;
    const name = data.name ?? existing.name;
    const description = data.description ?? existing.description;

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id: existing.id },
        data: {
          name,
          slug: data.slug ? await uniqueSlug(slugify(data.slug), existing.id) : existing.slug,
          categoryId: category.id,
          price: data.price ?? existing.price,
          mrp: data.mrp ?? existing.mrp,
          image: data.image ?? existing.image,
          paletteFrom: data.palette?.[0] ?? existing.paletteFrom,
          paletteTo: data.palette?.[1] ?? existing.paletteTo,
          description,
          makerId: data.maker !== undefined ? (maker?.id ?? null) : existing.makerId,
          makerName: data.maker ?? existing.makerName,
          craftTechnique: data.craft ?? existing.craftTechnique,
          originPlace: data.origin ?? existing.originPlace,
          makingDays: data.makingDays ?? existing.makingDays,
          highlights: data.highlights ? data.highlights.join('|') : existing.highlights,
          searchText: buildSearchText(name, category.name, description, {
            maker: data.maker ?? existing.makerName,
            craft: data.craft ?? existing.craftTechnique,
            origin: data.origin ?? existing.originPlace,
          }),
          isNew: data.isNew ?? existing.isNew,
          isTrending: data.isTrending ?? existing.isTrending,
          // Editing a soft-deleted product brings it back to the shop.
          isActive: true,
        },
      });

      // If variants were sent, replace the size list. Variants referenced
      // by orders are kept (stock zeroed) so order history stays intact.
      if (data.variants) {
        const keepSizes = data.variants.map((v) => v.size);
        await tx.productVariant.updateMany({
          where: { productId: updated.id, size: { notIn: keepSizes } },
          data: { stock: 0 },
        });
        for (const variant of data.variants) {
          await tx.productVariant.upsert({
            where: { productId_size: { productId: updated.id, size: variant.size } },
            create: { productId: updated.id, size: variant.size, stock: variant.stock },
            update: { stock: variant.stock },
          });
        }
      }
      return tx.product.findUniqueOrThrow({ where: { id: updated.id }, include: productInclude });
    }, { maxWait: 20000, timeout: 20000 });

    res.json(serializeProduct(product));
  }),
);

adminRouter.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const existing = await prisma.product.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) throw new ApiError(404, 'Product not found');

    // Soft delete: hide from the shop, keep the row for order history.
    await prisma.product.update({ where: { id: existing.id }, data: { isActive: false } });
    res.json({ message: 'Product removed from the shop' });
  }),
);

const stockSchema = z.object({
  size: z.string().trim().min(1),
  stock: z.number().int().min(0).max(100000),
});

adminRouter.patch(
  '/products/:id/stock',
  asyncHandler(async (req, res) => {
    const { size, stock } = stockSchema.parse(req.body);
    const product = await prisma.product.findUnique({ where: { id: Number(req.params.id) } });
    if (!product) throw new ApiError(404, 'Product not found');

    const variant = await prisma.productVariant.upsert({
      where: { productId_size: { productId: product.id, size } },
      create: { productId: product.id, size, stock },
      update: { stock },
    });
    res.json({ productId: product.id, size: variant.size, stock: variant.stock });
  }),
);
