/**
 * Domain models for the Kashmir Loom storefront.
 * Catalogue data comes from the API when it is reachable and from the
 * built-in list in ProductService when it is not — both are shaped
 * into these types, so components never deal with raw API payloads.
 */

/** Category slug, e.g. "shawls". Kept open because the API owns the list. */
export type CategorySlug = string;

export interface Category {
  slug: CategorySlug;
  name: string;
  blurb: string;
  /** [from, to] gradient stops — a soft tint behind the photo / fallback if it fails */
  palette: [string, string];
  /** Category photo */
  image: string;
  /** How many products the category has, when the API tells us */
  productCount?: number;
}

/** One size of a product and how many pieces are left, from the API. */
export interface ProductVariant {
  id: string | number;
  size: string;
  stock: number;
}

/** Who made this piece, how, where, and how long it took. */
export interface CraftPassport {
  maker: string;
  craft: string;
  origin: string;
  makingDays: number;
}

export interface Product {
  id: number | string;
  slug: string;
  name: string;
  category: CategorySlug;
  /** Selling price in INR */
  price: number;
  /** MRP in INR (before discount) */
  mrp: number;
  rating: number;       // 0-5
  reviews: number;
  isNew: boolean;
  isTrending: boolean;
  description: string;
  highlights: string[];
  sizes: string[];
  palette: [string, string];
  /** Product photo */
  image: string;
  /** Size-wise stock from the API. Absent for the built-in catalogue,
   *  where we honestly do not know stock levels. */
  variants?: ProductVariant[];
  /** The maker's stamp that travels with the product. */
  craftPassport?: CraftPassport;
  /** Total stock from the API, when it sends one. */
  stock?: number;
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount' | 'rating';

/** Discount percentage derived from price/MRP — single source of truth. */
export function discountPercent(product: Product): number {
  if (product.mrp <= product.price) return 0;
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

/** Format an INR amount the Indian way, e.g. 1299 -> "₹1,299". */
export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

/** Star row for a rating, e.g. 4 -> "★★★★☆". */
export function starRow(rating: number): string {
  const full = Math.min(5, Math.max(0, Math.round(rating)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}
