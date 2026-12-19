// Public catalogue: categories, product listing/detail, related items and
// reviews. No login needed to browse; posting a review needs an account.
// Author: Priyanshu Pal

import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';
import { productInclude, serializeCategory, serializeProduct } from '../utils/serialize';
import { catalogCache } from '../utils/cache';

export const catalogRouter = Router();

catalogRouter.get(
  '/categories',
  catalogCache,
  asyncHandler(async (req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { id: 'asc' },
      include: { _count: { select: { products: { where: { isActive: true } } } } },
    });
    res.json({ items: categories.map((c) => serializeCategory(c, c._count.products)) });
  }),
);

const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  sort: z.enum(['price-asc', 'price-desc', 'discount', 'rating', 'newest', 'popular']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  // Cap the page size so one request cannot pull the whole catalogue.
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

const SORT_ORDERS: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  'price-asc': { price: 'asc' },
  'price-desc': { price: 'desc' },
  rating: { rating: 'desc' },
  newest: { createdAt: 'desc' },
  popular: { reviewCount: 'desc' },
};

catalogRouter.get(
  '/products',
  catalogCache,
  asyncHandler(async (req, res) => {
    const query = listQuerySchema.parse(req.query);

    const where: Prisma.ProductWhereInput = { isActive: true };
    if (query.category) where.category = { slug: query.category };
    if (query.search) where.searchText = { contains: query.search.toLowerCase() };
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {};
      if (query.minPrice !== undefined) where.price.gte = query.minPrice;
      if (query.maxPrice !== undefined) where.price.lte = query.maxPrice;
    }
    if (query.minRating !== undefined) where.rating = { gte: query.minRating };
    if (query.inStock === 'true') where.variants = { some: { stock: { gt: 0 } } };

    // "discount" sorts by (mrp - price) / mrp, which Prisma cannot express
    // as an orderBy, so that one sort happens in code after fetching.
    // The catalogue is small; the other sorts stay in the database.
    // Count and page fetch run together — on a serverless function every
    // extra round trip to the database is time the shopper spends waiting.
    let total: number;
    let products;
    if (query.sort === 'discount') {
      const all = await prisma.product.findMany({ where, include: productInclude });
      total = all.length;
      all.sort((a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp);
      products = all.slice((query.page - 1) * query.limit, query.page * query.limit);
    } else {
      [total, products] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          include: productInclude,
          // Default order keeps trending/new items first, like a shop home page.
          orderBy: query.sort ? SORT_ORDERS[query.sort] : [{ isTrending: 'desc' }, { reviewCount: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
      ]);
    }

    res.json({
      items: products.map(serializeProduct),
      total,
      page: query.page,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    });
  }),
);

async function findProductOr404(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: productInclude,
  });
  if (!product) throw new ApiError(404, 'Product not found');
  return product;
}

catalogRouter.get(
  '/products/:slug',
  catalogCache,
  asyncHandler(async (req, res) => {
    const product = await findProductOr404(req.params.slug);
    res.json(serializeProduct(product));
  }),
);

catalogRouter.get(
  '/products/:slug/related',
  catalogCache,
  asyncHandler(async (req, res) => {
    const product = await findProductOr404(req.params.slug);

    // Same category first; if that is not enough, top up with trending items.
    const sameCategory = await prisma.product.findMany({
      where: { isActive: true, categoryId: product.categoryId, id: { not: product.id } },
      include: productInclude,
      orderBy: { reviewCount: 'desc' },
      take: 4,
    });
    let related = sameCategory;
    if (related.length < 4) {
      const trending = await prisma.product.findMany({
        where: {
          isActive: true,
          isTrending: true,
          id: { notIn: [product.id, ...related.map((p) => p.id)] },
        },
        include: productInclude,
        orderBy: { reviewCount: 'desc' },
        take: 4 - related.length,
      });
      related = [...related, ...trending];
    }
    res.json({ items: related.map(serializeProduct) });
  }),
);

catalogRouter.get(
  '/products/:slug/reviews',
  asyncHandler(async (req, res) => {
    const product = await findProductOr404(req.params.slug);
    const reviews = await prisma.review.findMany({
      where: { productId: product.id },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true } } },
      take: 100,
    });
    res.json({
      items: reviews.map((r) => ({
        id: r.id,
        userName: r.user.name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        // The frontend calls the review text "comment"; send both names.
        comment: r.body,
        verifiedPurchase: r.verifiedPurchase,
        createdAt: r.createdAt,
      })),
    });
  }),
);

const reviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().max(120).default(''),
    body: z.string().trim().max(2000).optional(),
    // The frontend sends the review text as "comment"; accept either name.
    comment: z.string().trim().max(2000).optional(),
  })
  .transform((data) => ({ rating: data.rating, title: data.title, body: data.body ?? data.comment ?? '' }));

catalogRouter.post(
  '/products/:slug/reviews',
  requireAuth,
  asyncHandler(async (req, res) => {
    const product = await findProductOr404(req.params.slug);
    const { rating, title, body } = reviewSchema.parse(req.body);
    const userId = req.user!.id;

    // Verified = this account actually ordered the product (and did not
    // cancel that order).
    const purchase = await prisma.orderItem.findFirst({
      where: {
        productId: product.id,
        order: { userId, status: { not: 'cancelled' } },
      },
    });

    // Save the review and refresh the product's aggregate rating together,
    // so the two can never disagree. The seeded rating/reviewCount act as
    // the starting aggregate; new reviews fold into it by weighted average.
    const review = await prisma.$transaction(async (tx) => {
      const existing = await tx.review.findUnique({
        where: { userId_productId: { userId, productId: product.id } },
      });

      const saved = await tx.review.upsert({
        where: { userId_productId: { userId, productId: product.id } },
        create: { userId, productId: product.id, rating, title, body, verifiedPurchase: !!purchase },
        update: { rating, title, body, verifiedPurchase: !!purchase },
      });

      const fresh = await tx.product.findUniqueOrThrow({ where: { id: product.id } });
      let newCount = fresh.reviewCount;
      let newRating: number;
      if (existing) {
        // Editing a review: swap the old score for the new one.
        newRating = (fresh.rating * fresh.reviewCount - existing.rating + rating) / Math.max(1, fresh.reviewCount);
      } else {
        newCount = fresh.reviewCount + 1;
        newRating = (fresh.rating * fresh.reviewCount + rating) / newCount;
      }
      await tx.product.update({
        where: { id: product.id },
        data: { rating: Math.round(newRating * 10) / 10, reviewCount: newCount },
      });
      return saved;
    }, { maxWait: 20000, timeout: 20000 });

    res.status(201).json({
      id: review.id,
      userName: req.user!.name,
      rating: review.rating,
      title: review.title,
      body: review.body,
      comment: review.body,
      verifiedPurchase: review.verifiedPurchase,
      createdAt: review.createdAt,
    });
  }),
);
