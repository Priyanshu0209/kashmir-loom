import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Product } from '../models/product.model';
import { ApiService, errorMessage } from './api.service';
import { AuthService } from './auth.service';
import { ProductService } from './product.service';
import { ToastService } from './toast.service';

const STORAGE_KEY = 'kashmir-loom-wishlist';
const SIZE_KEY = 'kashmir-loom-wishlist-sizes';

/**
 * Wishlist. Guests keep theirs in localStorage (full product copies,
 * so the page renders offline); signed-in shoppers sync to the
 * server, with the local copy kept as a cache so a server hiccup
 * never makes the wishlist look empty.
 */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private productService = inject(ProductService);
  private toast = inject(ToastService);

  items = signal<Product[]>(this.loadLocal());
  loading = signal(false);
  syncError = signal('');

  count = computed(() => this.items().length);
  slugs = computed(() => new Set(this.items().map(p => p.slug)));

  constructor() {
    if (this.auth.isLoggedIn()) void this.loadFromServer();
  }

  has(slug: string): boolean {
    return this.slugs().has(slug);
  }

  /** Heart-button behaviour: add if absent, remove if present. */
  toggle(product: Product, size?: string): void {
    if (this.has(product.slug)) {
      this.remove(product);
    } else {
      this.add(product, size);
    }
  }

  /** Size the shopper picked when saving this piece, if any. */
  savedSize(slug: string): string | undefined {
    return this.loadSizes()[slug];
  }

  private loadSizes(): Record<string, string> {
    try {
      const parsed = JSON.parse(localStorage.getItem(SIZE_KEY) ?? '{}') as Record<string, string>;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private saveSize(slug: string, size?: string): void {
    try {
      const sizes = this.loadSizes();
      if (size) sizes[slug] = size; else delete sizes[slug];
      localStorage.setItem(SIZE_KEY, JSON.stringify(sizes));
    } catch {
      // private mode — size memory just will not persist
    }
  }

  add(product: Product, size?: string): void {
    if (size) this.saveSize(product.slug, size);
    if (this.has(product.slug)) return;
    this.items.update(list => [product, ...list]);
    this.saveLocal();
    this.toast.success(`${product.name} saved to your wishlist.`);
    if (this.auth.isLoggedIn()) void this.syncAdd(product.slug);
  }

  remove(product: Product, silent = false): void {
    this.saveSize(product.slug);
    this.items.update(list => list.filter(p => p.slug !== product.slug));
    this.saveLocal();
    if (!silent) this.toast.info(`${product.name} removed from your wishlist.`);
    if (this.auth.isLoggedIn()) void this.syncRemove(product.slug);
  }

  /** After login: send guest picks up, then show the server's list. */
  async syncAfterLogin(): Promise<void> {
    const guestSlugs = this.items().map(p => p.slug);
    for (const slug of guestSlugs) {
      try {
        await firstValueFrom(this.api.post('/wishlist', { productSlug: slug }));
      } catch {
        // one bad slug should not block the rest; loadFromServer reports state
      }
    }
    await this.loadFromServer();
  }

  onLogout(): void {
    this.syncError.set('');
    this.items.set(this.loadLocal());
  }

  async loadFromServer(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.api.get<{ items: unknown[] }>('/wishlist'),
      );
      const products = (res.items ?? [])
        .map(item => this.normaliseItem(item))
        .filter((p): p is Product => !!p);
      this.items.set(products);
      this.saveLocal();
      this.syncError.set('');
    } catch (err) {
      this.syncError.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private async syncAdd(slug: string): Promise<void> {
    try {
      await firstValueFrom(this.api.post('/wishlist', { productSlug: slug }));
      this.syncError.set('');
    } catch (err) {
      this.syncError.set(errorMessage(err));
      this.toast.error('Saved on this device, but we could not sync your wishlist. ' + errorMessage(err));
    }
  }

  private async syncRemove(slug: string): Promise<void> {
    try {
      await firstValueFrom(this.api.delete(`/wishlist/${encodeURIComponent(slug)}`));
      this.syncError.set('');
    } catch (err) {
      this.syncError.set(errorMessage(err));
      this.toast.error(errorMessage(err));
    }
  }

  /** Server items may be slugs, { productSlug }, or full products. */
  private normaliseItem(item: unknown): Product | undefined {
    if (typeof item === 'string') return this.productService.getProduct(item);
    const raw = item as Record<string, unknown>;
    const nested = raw['product'] as Record<string, unknown> | undefined;
    const slug = String(raw['productSlug'] ?? raw['slug'] ?? nested?.['slug'] ?? '');
    const local = this.productService.getProduct(slug);
    if (local) return local;
    const source = nested ?? raw;
    if (!slug || !source['name']) return undefined;
    return {
      id: (source['id'] as string | number) ?? slug,
      slug,
      name: String(source['name']),
      category: String(source['category'] ?? ''),
      price: Number(source['price'] ?? 0),
      mrp: Number(source['mrp'] ?? source['price'] ?? 0),
      rating: Number(source['rating'] ?? 0),
      reviews: Number(source['reviews'] ?? 0),
      isNew: Boolean(source['isNew']),
      isTrending: Boolean(source['isTrending']),
      description: String(source['description'] ?? ''),
      highlights: [],
      sizes: Array.isArray(source['sizes']) ? (source['sizes'] as unknown[]).map(String) : ['One Size'],
      palette: ['#8c2f39', '#d98a94'],
      image: String(source['image'] ?? ''),
    };
  }

  private loadLocal(): Product[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Product[];
      return Array.isArray(parsed) ? parsed.filter(p => p && p.slug && p.name) : [];
    } catch {
      return [];
    }
  }

  private saveLocal(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
    } catch {
      // private mode — wishlist still works for this session
    }
  }
}
