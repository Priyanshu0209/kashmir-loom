// Shared cart helpers used by the cart, coupon and checkout routes.
// Author: Priyanshu Pal

import { prisma } from '../db';
import { ApiError } from '../middleware/error';

// A cart row with everything needed to price it and display it.
export async function getCartItems(userId: number) {
  return prisma.cartItem.findMany({
    where: { userId },
    orderBy: { id: 'asc' },
    include: { variant: { include: { product: true } } },
  });
}

export type CartRow = Awaited<ReturnType<typeof getCartItems>>[number];

export function cartSubtotal(items: CartRow[]): number {
  return items.reduce((sum, item) => sum + item.variant.product.price * item.quantity, 0);
}

export function serializeCart(items: CartRow[]) {
  return {
    items: items.map((item) => ({
      id: item.id,
      productSlug: item.variant.product.slug,
      productName: item.variant.product.name,
      image: item.variant.product.image,
      size: item.variant.size,
      unitPrice: item.variant.product.price,
      quantity: item.quantity,
      lineTotal: item.variant.product.price * item.quantity,
      stock: item.variant.stock,
    })),
    subtotal: cartSubtotal(items),
  };
}

// Find the variant a shopper picked, with friendly errors for the two ways
// it can be wrong (unknown product, size that product does not come in).
export async function findVariant(productSlug: string, size: string) {
  const product = await prisma.product.findFirst({
    where: { slug: productSlug, isActive: true },
  });
  if (!product) throw new ApiError(404, 'Product not found');

  const variant = await prisma.productVariant.findUnique({
    where: { productId_size: { productId: product.id, size } },
  });
  if (!variant) throw new ApiError(400, `Size "${size}" is not available for this product`);
  return { product, variant };
}

// Add quantity to the cart, never exceeding available stock. Returns the
// quantity that actually landed in the cart (used by guest-cart merge).
export async function addToCart(userId: number, variantId: number, stock: number, quantity: number) {
  const existing = await prisma.cartItem.findUnique({
    where: { userId_variantId: { userId, variantId } },
  });
  const wanted = (existing?.quantity || 0) + quantity;
  const capped = Math.min(wanted, stock);
  if (capped <= 0) return 0;

  await prisma.cartItem.upsert({
    where: { userId_variantId: { userId, variantId } },
    create: { userId, variantId, quantity: capped },
    update: { quantity: capped },
  });
  return capped;
}
