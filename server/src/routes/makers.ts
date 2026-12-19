// Karigar ki dukaan — makers are first-class data here, not a name
// typed on a product. Listing, one maker's profile with their
// pieces, and the places the catalogue comes from (Safar map).
// Author: Priyanshu Pal

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { ApiError, asyncHandler } from '../middleware/error';
import { productInclude, serializeMaker, serializeProduct } from '../utils/serialize';
import { catalogCache } from '../utils/cache';

export const makerRouter = Router();

const listQuerySchema = z.object({
  place: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

// Stats for a page of makers in two queries total (groupBy + the
// slowest piece per maker), never one query per maker.
async function makerStats(makerIds: number[]) {
  const [grouped, slowest] = await Promise.all([
    prisma.product.groupBy({
      by: ['makerId'],
      where: { makerId: { in: makerIds }, isActive: true },
      _count: { _all: true },
      _max: { makingDays: true },
      _min: { price: true },
    }),
    prisma.product.findMany({
      where: { makerId: { in: makerIds }, isActive: true },
      orderBy: [{ makingDays: 'desc' }, { id: 'asc' }],
      select: { makerId: true, name: true, slug: true, makingDays: true },
    }),
  ]);

  const stats = new Map<number, ReturnType<typeof emptyStats>>();
  function emptyStats() {
    return { productCount: 0, slowestDays: 0, fromPrice: null as number | null, onLoom: null as null | { productName: string; productSlug: string; makingDays: number } };
  }
  for (const row of grouped) {
    if (row.makerId == null) continue;
    stats.set(row.makerId, {
      productCount: row._count._all,
      slowestDays: row._max.makingDays ?? 0,
      fromPrice: row._min.price,
      onLoom: null,
    });
  }
  // slowest list is sorted desc, so the first row per maker is theirs
  for (const product of slowest) {
    if (product.makerId == null) continue;
    const entry = stats.get(product.makerId);
    if (entry && !entry.onLoom) {
      entry.onLoom = { productName: product.name, productSlug: product.slug, makingDays: product.makingDays };
    }
  }
  return { stats, emptyStats };
}

makerRouter.get(
  '/makers',
  catalogCache,
  asyncHandler(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const where = { isActive: true, ...(query.place ? { place: query.place } : {}) };

    const [total, makers] = await Promise.all([
      prisma.maker.count({ where }),
      prisma.maker.findMany({
        where,
        // Sabse zyada haath ke kaam wale pehle — home par yahi dikhta hai.
        orderBy: [{ yearsExperience: 'desc' }, { name: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const { stats, emptyStats } = await makerStats(makers.map((m) => m.id));
    res.json({
      items: makers.map((m) => serializeMaker(m, stats.get(m.id) ?? emptyStats())),
      total,
      page: query.page,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    });
  }),
);

makerRouter.get(
  '/makers/:slug',
  catalogCache,
  asyncHandler(async (req, res) => {
    const maker = await prisma.maker.findFirst({
      where: { slug: req.params.slug, isActive: true },
    });
    if (!maker) throw new ApiError(404, 'Maker not found');

    const [products, { stats, emptyStats }] = await Promise.all([
      prisma.product.findMany({
        where: { makerId: maker.id, isActive: true },
        include: productInclude,
        orderBy: [{ makingDays: 'desc' }, { reviewCount: 'desc' }],
        take: 48,
      }),
      makerStats([maker.id]),
    ]);

    res.json({
      ...serializeMaker(maker, stats.get(maker.id) ?? emptyStats()),
      products: products.map(serializeProduct),
    });
  }),
);

// Safar map ke stops: har sheher, wahan ki kala, kitne pieces.
makerRouter.get(
  '/places',
  catalogCache,
  asyncHandler(async (req, res) => {
    const grouped = await prisma.product.groupBy({
      by: ['originPlace'],
      where: { isActive: true, originPlace: { not: '' } },
      _count: { _all: true },
      orderBy: { _count: { originPlace: 'desc' } },
    });
    const makers = await prisma.maker.findMany({
      where: { isActive: true },
      select: { place: true, craft: true },
      orderBy: { yearsExperience: 'desc' },
    });
    const craftByPlace = new Map<string, string>();
    for (const maker of makers) {
      if (!craftByPlace.has(maker.place)) craftByPlace.set(maker.place, maker.craft);
    }
    res.json({
      items: grouped.map((row) => ({
        place: row.originPlace,
        craft: craftByPlace.get(row.originPlace) ?? '',
        productCount: row._count._all,
      })),
    });
  }),
);
