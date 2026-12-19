import { inject, Injectable, signal } from '@angular/core';
import { Product } from '../models/product.model';
import { ProductService } from './product.service';

const STORAGE_KEY = 'kashmir-loom-recently-viewed';
const MAX_ITEMS = 8;

/**
 * "Recently viewed" rail, kept in localStorage as product slugs.
 * Slugs are resolved against the catalogue on read, so a product
 * that leaves the catalogue simply drops out of the rail.
 */
@Injectable({ providedIn: 'root' })
export class RecentlyViewedService {
  private productService = inject(ProductService);

  private slugs = signal<string[]>(this.load());

  /** Record a product view (most recent first, no duplicates). */
  record(slug: string): void {
    this.slugs.update(list => [slug, ...list.filter(s => s !== slug)].slice(0, MAX_ITEMS));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.slugs()));
    } catch {
      // private mode — the rail just will not persist
    }
  }

  /** Viewed products, optionally excluding the one being looked at. */
  products(excludeSlug?: string): Product[] {
    return this.slugs()
      .filter(slug => slug !== excludeSlug)
      .map(slug => this.productService.getProduct(slug))
      .filter((p): p is Product => !!p);
  }

  private load(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter(s => typeof s === 'string') : [];
    } catch {
      return [];
    }
  }
}
