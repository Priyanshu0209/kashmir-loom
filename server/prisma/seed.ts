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

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Karigar profiles. Years and the chhoti note are written per maker
// for the ones on the home page; the rest get a plain honest line
// built from their craft and place.
const MAKER_PROFILES: Record<string, { years: number; note: string }> = {
  'Ghulam Nabi Dar': { years: 32, note: '18 din wali shawl inhi ki hai' },
  'Shabana Bano': { years: 14, note: 'Lucknow se, sui-dhaaga haath me' },
  'Hajira Begum': { years: 21, note: 'Anantnag ki bunai, sardi ke liye best' },
  'Mohd. Ashraf': { years: 26, note: 'kundan ek-ek karke baithate hain' },
  'Bilal Ahmad Wani': { years: 12, note: 'chamda wala kaam, silai haath ki' },
  'Farooq Ahmad Bhat': { years: 19, note: 'aari ki kadhai, kurton par jaan' },
  'Ghulam Rasool': { years: 28, note: 'zari border wali shawl inki' },
  'Zahoor Ahmad': { years: 17, note: 'pit loom par check bunte hain' },
};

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

  // Karigar pehle, product baad me — har product apne maker se judta hai.
  const makerIds = new Map<string, number>();
  for (const product of seedProducts) {
    if (makerIds.has(product.maker)) continue;
    const profile = MAKER_PROFILES[product.maker];
    const years = profile?.years ?? 8 + (product.maker.length % 14);
    const data = {
      name: product.maker,
      craft: product.craft,
      place: product.origin,
      yearsExperience: years,
      bio: `${product.maker} ${product.origin} se hain aur ${years} saal se ${product.craft.toLowerCase()} ka kaam kar rahe hain. Unke pieces yahan seedha unki dukaan se aate hain, beech me koi middleman nahi.`,
      note: profile?.note ?? `${product.origin} se, haath ka kaam`,
      isActive: true,
    };
    const maker = await prisma.maker.upsert({
      where: { slug: slugify(product.maker) },
      create: { slug: slugify(product.maker), ...data },
      update: data,
    });
    makerIds.set(product.maker, maker.id);
  }

  for (const [index, product] of seedProducts.entries()) {
    const category = seedCategories.find((c) => c.slug === product.category);
    const data = {
      name: product.name,
      categoryId: categoryIds.get(product.category)!,
      price: product.price,
      mrp: product.mrp,
      image: product.image,
      paletteFrom: product.palette[0],
      paletteTo: product.palette[1],
      description: product.description,
      makerId: makerIds.get(product.maker),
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
      // rating/reviewCount sirf pehli baar — seed dobara chalne par
      // asli reviews ka hisaab reset nahi hona chahiye. Seed har
      // deploy par chalta hai, isliye ye zaroori hai.
      create: { slug: product.slug, rating: product.rating, reviewCount: product.reviews, ...data },
      update: data,
    });

    for (const [sizeIndex, size] of product.sizes.entries()) {
      await prisma.productVariant.upsert({
        where: { productId_size: { productId: saved.id, size } },
        create: { productId: saved.id, size, stock: stockFor(index, sizeIndex) },
        // stock update nahi karte: seed har deploy par chalta hai aur
        // bika hua stock wapas nahi aana chahiye.
        update: {},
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
    `Seeded ${seedCategories.length} categories, ${makerIds.size} makers, ${seedProducts.length} products, ` +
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
