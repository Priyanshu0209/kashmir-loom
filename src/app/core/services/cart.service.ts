import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { FREE_SHIPPING_ABOVE, SHIPPING_FEE } from '../config';
import { Product } from '../models/product.model';
import { AppliedCoupon } from '../models/shop.model';
import { ApiService, errorMessage } from './api.service';
import { AuthService } from './auth.service';
import { ProductService } from './product.service';
import { ToastService } from './toast.service';

/**
 * One line in the bag: a product in one size, with a quantity.
 * The same product in two sizes counts as two separate lines.
 * This shape is the same for guests (localStorage) and signed-in
 * shoppers (server cart), so the drawer and cart page do not care
 * where the bag is stored.
 */
export interface CartItem {
  /** Stable key for lists: slug + size */
  key: string;
  /** Server cart-line id, present when the bag lives on the server */
  serverId?: string | number;
  productSlug: string;
  productName: string;
  image: string;
  palette: [string, string];
  size: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  /** Stock left for this size, when the server tells us */
  stock?: number;
}

// What guests keep in localStorage: just enough to rebuild the bag
// from the catalogue, so prices never go stale.
interface SavedItem {
  slug?: string;
  id?: number; // older saved bags used the numeric id
  size: string;
  quantity: number;
}

const STORAGE_KEY = 'kashmir-loom-cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private productService = inject(ProductService);
  private toast = inject(ToastService);

  items = signal<CartItem[]>(this.loadGuestCart());
  loading = signal(false);
  /** Set when the server bag could not be loaded/synced (API down). */
  syncError = signal('');

  // drawer open/close lives here so the header, product page and
  // product cards can all open the same drawer
  drawerOpen = signal(false);

  coupon = signal<AppliedCoupon | null>(null);

  count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  subtotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );
  mrpTotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.mrp * item.quantity, 0),
  );
  couponDiscount = computed(() => {
    const c = this.coupon();
    if (!c) return 0;
    const off = c.discountAmount > 0
      ? c.discountAmount
      : Math.round((this.subtotal() * c.discountPercent) / 100);
    return Math.min(off, this.subtotal());
  });
  shipping = computed(() =>
    this.items().length === 0 || this.subtotal() - this.couponDiscount() >= FREE_SHIPPING_ABOVE
      ? 0
      : SHIPPING_FEE,
  );
  total = computed(() => Math.max(0, this.subtotal() - this.couponDiscount() + this.shipping()));
  amountForFreeShipping = computed(() =>
    Math.max(0, FREE_SHIPPING_ABOVE - (this.subtotal() - this.couponDiscount())),
  );
  freeShippingProgress = computed(() =>
    Math.min(100, Math.round(((this.subtotal() - this.couponDiscount()) / FREE_SHIPPING_ABOVE) * 100)),
  );

  constructor() {
    // returning signed-in shopper: their bag lives on the server
    if (this.auth.isLoggedIn()) void this.loadServerCart();
  }

  // ---- everyday bag actions -----------------------------------------
  // Guests: localStorage. Signed in: the server cart, updated
  // optimistically so the UI feels instant, with a toast if the
  // server cannot be reached (the local copy stays as the fallback).

  add(product: Product, size: string, quantity = 1): void {
    const key = `${product.slug}__${size}`;
    this.items.update(items => {
      const existing = items.find(item => item.key === key);
      if (existing) {
        return items.map(item =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [...items, {
        key,
        productSlug: product.slug,
        productName: product.name,
        image: product.image,
        palette: product.palette,
        size,
        unitPrice: product.price,
        mrp: product.mrp,
        quantity,
        stock: product.variants?.find(v => v.size === size)?.stock ?? product.stock,
      }];
    });
    if (this.auth.isLoggedIn()) {
      void this.syncAdd(product.slug, size, quantity);
    } else {
      this.saveGuestCart();
    }
  }

  remove(item: CartItem): void {
    this.items.update(items => items.filter(i => i.key !== item.key));
    if (this.auth.isLoggedIn() && item.serverId != null) {
      void this.syncRemove(item);
    } else if (!this.auth.isLoggedIn()) {
      this.saveGuestCart();
    }
  }

  // quantity never drops below 1 from here — removing is its own button
  updateQuantity(item: CartItem, quantity: number): void {
    const cap = item.stock != null ? Math.max(1, item.stock) : 10;
    const safeQty = Math.min(cap, Math.max(1, quantity));
    this.items.update(items =>
      items.map(i => (i.key === item.key ? { ...i, quantity: safeQty } : i)),
    );
    if (this.auth.isLoggedIn() && item.serverId != null) {
      void this.syncQuantity(item, safeQty);
    } else if (!this.auth.isLoggedIn()) {
      this.saveGuestCart();
    }
  }

  clear(): void {
    this.items.set([]);
    this.coupon.set(null);
    if (!this.auth.isLoggedIn()) this.saveGuestCart();
  }

  openDrawer(): void {
    this.drawerOpen.set(true);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  // ---- sign-in / sign-out hand-over ---------------------------------

  /**
   * After login: push the guest bag into the server cart, then show
   * the server's version (it is the source of truth for prices/stock).
   * If the server cannot be reached, the guest bag stays on screen
   * and we say so — nothing silently disappears.
   */
  async mergeGuestCart(): Promise<void> {
    // guest-storage lines plus any in-memory lines that never synced
    const guestItems = this.loadGuestCart();
    for (const item of this.items()) {
      if (item.serverId == null && !guestItems.some(g => g.key === item.key)) {
        guestItems.push(item);
      }
    }
    if (guestItems.length === 0) {
      await this.loadServerCart();
      return;
    }
    this.loading.set(true);
    try {
      await firstValueFrom(this.api.post('/cart/merge', {
        items: guestItems.map(item => ({
          productSlug: item.productSlug,
          size: item.size,
          quantity: item.quantity,
        })),
      }));
      await this.loadServerCart();
      if (!this.syncError()) {
        try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
        this.toast.success('Your bag was saved to your account.');
      }
    } catch (err) {
      this.syncError.set(errorMessage(err));
      this.toast.error('Signed in, but we could not save your bag to your account yet. It is still here on this device.');
    } finally {
      this.loading.set(false);
    }
  }

  /** After logout the server bag stays on the server; show the guest bag. */
  onLogout(): void {
    this.coupon.set(null);
    this.syncError.set('');
    this.items.set(this.loadGuestCart());
  }

  async loadServerCart(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.api.get<{ items: Record<string, unknown>[]; subtotal?: number }>('/cart'),
      );
      this.items.set((res.items ?? []).map(raw => this.normaliseServerItem(raw)));
      this.syncError.set('');
    } catch (err) {
      // keep whatever is on screen; the page shows syncError with a retry
      this.syncError.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  // ---- coupons --------------------------------------------------------

  async validateCoupon(code: string): Promise<boolean> {
    const clean = code.trim().toUpperCase();
    if (!clean) return false;
    try {
      const res = await firstValueFrom(
        this.api.post<Record<string, unknown>>('/coupons/validate', { code: clean }),
      );
      if (res['valid'] === false) {
        this.toast.error(String(res['message'] ?? 'That coupon is not valid.'));
        return false;
      }
      this.coupon.set({
        code: clean,
        discountAmount: Number(res['discountAmount'] ?? res['discount'] ?? res['amount'] ?? 0),
        discountPercent: Number(res['discountPercent'] ?? res['percent'] ?? res['percentage'] ?? 0),
        message: res['message'] ? String(res['message']) : undefined,
      });
      this.toast.success(`Coupon ${clean} applied.`);
      return true;
    } catch (err) {
      this.toast.error(errorMessage(err));
      return false;
    }
  }

  removeCoupon(): void {
    this.coupon.set(null);
  }

  // ---- server sync helpers --------------------------------------------

  private async syncAdd(productSlug: string, size: string, quantity: number): Promise<void> {
    try {
      await firstValueFrom(this.api.post('/cart/items', { productSlug, size, quantity }));
      await this.loadServerCart();
    } catch (err) {
      this.syncError.set(errorMessage(err));
      this.toast.error('Added here, but we could not save it to your account bag. ' + errorMessage(err));
    }
  }

  private async syncRemove(item: CartItem): Promise<void> {
    try {
      await firstValueFrom(this.api.delete(`/cart/items/${encodeURIComponent(String(item.serverId))}`));
      this.syncError.set('');
    } catch (err) {
      this.syncError.set(errorMessage(err));
      this.toast.error(errorMessage(err));
    }
  }

  private async syncQuantity(item: CartItem, quantity: number): Promise<void> {
    try {
      await firstValueFrom(
        this.api.patch(`/cart/items/${encodeURIComponent(String(item.serverId))}`, { quantity }),
      );
      this.syncError.set('');
    } catch (err) {
      this.syncError.set(errorMessage(err));
      this.toast.error(errorMessage(err));
    }
  }

  private normaliseServerItem(raw: Record<string, unknown>): CartItem {
    const slug = String(raw['productSlug'] ?? raw['slug'] ?? '');
    const local = this.productService.getProduct(slug);
    const size = String(raw['size'] ?? 'One Size');
    const unitPrice = Number(raw['unitPrice'] ?? raw['price'] ?? local?.price ?? 0);
    return {
      key: `${slug}__${size}`,
      serverId: raw['id'] as string | number | undefined,
      productSlug: slug,
      productName: String(raw['productName'] ?? raw['name'] ?? local?.name ?? slug),
      image: String(raw['image'] ?? local?.image ?? ''),
      palette: local?.palette ?? ['#8c2f39', '#d98a94'],
      size,
      unitPrice,
      mrp: Number(raw['mrp'] ?? local?.mrp ?? unitPrice),
      quantity: Number(raw['quantity'] ?? 1),
      stock: raw['stock'] != null ? Number(raw['stock']) : undefined,
    };
  }

  // ---- guest storage ----------------------------------------------------

  private loadGuestCart(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const saved = JSON.parse(raw) as SavedItem[];
      const items: CartItem[] = [];
      for (const entry of saved) {
        const product = entry.slug
          ? this.productService.getProduct(entry.slug)
          : this.productService.getProducts().find(p => p.id === entry.id);
        // skip anything that no longer exists in the catalogue
        if (product && entry.quantity > 0) {
          items.push({
            key: `${product.slug}__${entry.size}`,
            productSlug: product.slug,
            productName: product.name,
            image: product.image,
            palette: product.palette,
            size: entry.size,
            unitPrice: product.price,
            mrp: product.mrp,
            quantity: entry.quantity,
          });
        }
      }
      return items;
    } catch {
      // corrupted storage should never break the page — start empty
      return [];
    }
  }

  private saveGuestCart(): void {
    try {
      const saved: SavedItem[] = this.items().map(item => ({
        slug: item.productSlug,
        size: item.size,
        quantity: item.quantity,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // storage full / private mode — the bag still works this session
    }
  }
}
