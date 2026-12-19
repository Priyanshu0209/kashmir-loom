// Functions that shape database rows into the JSON the frontend consumes.
// Keeping this in one file means the product shape is identical everywhere
// (listing, detail, wishlist, related) instead of drifting per route.
// Author: Priyanshu Pal

import { Category, Maker, Order, OrderItem, Product, ProductVariant } from '@prisma/client';

export type ProductWithRelations = Product & {
  category: Category;
  variants: ProductVariant[];
  maker?: Maker | null;
};

// Prisma include used whenever we return a product to the client.
export const productInclude = {
  category: true,
  maker: true,
  variants: { orderBy: { id: 'asc' as const } },
};

export function serializeProduct(product: ProductWithRelations) {
  const stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category.slug,
    price: product.price,
    mrp: product.mrp,
    rating: product.rating,
    reviews: product.reviewCount,
    isNew: product.isNew,
    isTrending: product.isTrending,
    description: product.description,
    highlights: product.highlights ? product.highlights.split('|') : [],
    sizes: product.variants.map((v) => v.size),
    variants: product.variants.map((v) => ({ id: v.id, size: v.size, stock: v.stock })),
    // Craft Passport — the maker's name goes out with every product.
    craftPassport: {
      maker: product.makerName,
      makerSlug: product.maker?.slug ?? slugify(product.makerName),
      craft: product.craftTechnique,
      origin: product.originPlace,
      makingDays: product.makingDays,
    },
    image: product.image,
    palette: [product.paletteFrom, product.paletteTo],
    stock,
  };
}

export function serializeCategory(category: Category, productCount: number) {
  return {
    slug: category.slug,
    name: category.name,
    blurb: category.blurb,
    image: category.image,
    palette: [category.paletteFrom, category.paletteTo],
    productCount,
  };
}

export interface MakerStats {
  productCount: number;
  slowestDays: number;
  fromPrice: number | null;
  onLoom: { productName: string; productSlug: string; makingDays: number } | null;
}

export function serializeMaker(maker: Maker, stats: MakerStats) {
  return {
    id: maker.id,
    slug: maker.slug,
    name: maker.name,
    craft: maker.craft,
    place: maker.place,
    yearsExperience: maker.yearsExperience,
    bio: maker.bio,
    note: maker.note,
    productCount: stats.productCount,
    slowestDays: stats.slowestDays,
    fromPrice: stats.fromPrice,
    // Sabse dheere banne wala piece — "abhi loom par" wali feeling.
    currentlyOnLoom: stats.onLoom,
  };
}

type OrderItemRow = OrderItem & { product?: { slug: string; image: string } | null };

export function serializeOrder(
  order: Order & { items: OrderItemRow[]; user?: { name: string; email: string } | null },
) {
  return {
    id: order.id,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentProvider: order.paymentProvider,
    paidAt: order.paidAt,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    total: order.total,
    couponCode: order.couponCode,
    address: {
      fullName: order.shipFullName,
      phone: order.shipPhone,
      line1: order.shipLine1,
      line2: order.shipLine2,
      city: order.shipCity,
      state: order.shipState,
      pincode: order.shipPincode,
    },
    customerName: order.user?.name,
    customerEmail: order.user?.email,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productSlug: item.product?.slug ?? '',
      image: item.product?.image ?? '',
      productName: item.productName,
      size: item.size,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.unitPrice * item.quantity,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

// Lowercased haystack for case-insensitive search on both databases.
export function buildSearchText(
  name: string,
  categoryName: string,
  description: string,
  passport?: { maker?: string; craft?: string; origin?: string },
): string {
  const extra = passport ? `${passport.maker ?? ''} ${passport.craft ?? ''} ${passport.origin ?? ''}` : '';
  return `${name} ${categoryName} ${description} ${extra}`.toLowerCase();
}

// "Handwoven Pashmina Shawl!" -> "handwoven-pashmina-shawl"
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
