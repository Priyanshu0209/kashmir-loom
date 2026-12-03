/**
 * Domain models for the 15-11 storefront.
 * All catalogue data is strongly typed here and served
 * through ProductService — components never use raw literals.
 */

export type CategorySlug =
  | 'shirts' | 'kurtas' | 'shawls' | 'ethnic' | 'formal' | 'casual'
  | 'winter' | 'western' | 'accessories' | 'jewellery' | 'bags'
  | 'kids' | 'footwear' | 'watches';

export interface Category {
  slug: CategorySlug;
  name: string;
  blurb: string;
  /** [from, to] gradient stops — kept as a soft tint behind the photo / fallback if it fails */
  palette: [string, string];
  /** Category photo (free stock library, hotlinked — see README notes) */
  image: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: CategorySlug;
  /** Selling price in INR */
  price: number;
  /** MRP in INR (before discount) */
  mrp: number;
  rating: number;       // 0–5
  reviews: number;
  isNew: boolean;
  isTrending: boolean;
  description: string;
  highlights: string[];
  sizes: string[];
  palette: [string, string];
  /** Product photo (free stock library, hotlinked — see README notes) */
  image: string;
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount' | 'rating';

/** Discount percentage derived from price/MRP — single source of truth. */
export function discountPercent(product: Product): number {
  if (product.mrp <= product.price) return 0;
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

/** Format an INR amount the Indian way, e.g. 1299 -> "₹1,299". */
export function formatINR(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}
