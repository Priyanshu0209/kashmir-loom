// Database seed: the 14 categories and 28 products from the storefront,
// plus a dev admin, a demo customer and two coupons.
// Safe to run more than once — everything is upserted by its unique key,
// so re-running refreshes the catalogue instead of duplicating it.
// Author: Priyanshu Pal

import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';
import { seedCategories, seedProducts } from './seed-data';

const prisma = new PrismaClient();

// Deterministic pseudo-stock between 5 and 40, so every size has a
// believable quantity and the numbers do not change between seed runs.
function stockFor(productIndex: number, sizeIndex: number): number {
  return 5 + ((productIndex * 7 + sizeIndex * 11) % 36);
}

async function main(): Promise<void> {
  const categoryIds = new Map<string, number>();
  for (const category of seedCategories) {
    const saved = await prisma.category.upsert({
      where: { slug: category.slug },
      create: {
        slug: category.slug,
        name: category.name,
        blurb: category.blurb,
        image: category.image,
        paletteFrom: category.palette[0],
        paletteTo: category.palette[1],
      },
      update: {
        name: category.name,
        blurb: category.blurb,
        image: category.image,
        paletteFrom: category.palette[0],
        paletteTo: category.palette[1],
      },
    });
    categoryIds.set(category.slug, saved.id);
  }

  for (const [index, product] of seedProducts.entries()) {
    const category = seedCategories.find((c) => c.slug === product.category);
    const data = {
      name: product.name,
      categoryId: categoryIds.get(product.category)!,
      price: product.price,
      mrp: product.mrp,
      rating: product.rating,
      reviewCount: product.reviews,
      image: product.image,
      paletteFrom: product.palette[0],
      paletteTo: product.palette[1],
      description: product.description,
      makerName: product.maker,
      craftTechnique: product.craft,
      originPlace: product.origin,
      makingDays: product.makingDays,
      highlights: product.highlights.join('|'),
      searchText: `${product.name} ${category?.name || ''} ${product.description} ${product.maker} ${product.craft} ${product.origin}`.toLowerCase(),
      isNew: product.isNew,
      isTrending: product.isTrending,
      isActive: true,
    };
    const saved = await prisma.product.upsert({
      where: { slug: product.slug },
      create: { slug: product.slug, ...data },
      update: data,
    });

    for (const [sizeIndex, size] of product.sizes.entries()) {
      await prisma.productVariant.upsert({
        where: { productId_size: { productId: saved.id, size } },
        create: { productId: saved.id, size, stock: stockFor(index, sizeIndex) },
        update: { stock: stockFor(index, sizeIndex) },
      });
    }
  }

  // Dev-only accounts. Change the admin password before any real deployment.
  const users = [
    { name: 'Store Admin', email: 'admin@kashmirloom.local', password: 'Admin@123', role: 'admin' },
    { name: 'Demo Customer', email: 'demo@kashmirloom.local', password: 'Demo@123', role: 'user' },
  ];
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      create: {
        name: user.name,
        email: user.email,
        role: user.role,
        passwordHash: await hashPassword(user.password),
      },
      update: { name: user.name, role: user.role },
    });
  }

  const coupons = [
    { code: 'WELCOME10', percentOff: 10, minSubtotal: 999 },
    { code: 'FESTIVE15', percentOff: 15, minSubtotal: 2499 },
  ];
  for (const coupon of coupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      create: { ...coupon, active: true },
      update: { ...coupon, active: true },
    });
  }

  console.log(
    `Seeded ${seedCategories.length} categories, ${seedProducts.length} products, ` +
      `${users.length} users and ${coupons.length} coupons.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
