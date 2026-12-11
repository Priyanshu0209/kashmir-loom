import { computed, inject, Injectable, signal } from '@angular/core';
import { Product } from '../models/product.model';
import { ProductService } from './product.service';

// One line in the bag: a product in one size, with a quantity.
// The same product in two sizes counts as two separate lines.
export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

// What actually gets saved in localStorage. I only store the product id,
// size and quantity — the full product details are looked up again from
// ProductService when the page loads, so prices never go stale.
interface SavedItem {
  id: number;
  size: string;
  quantity: number;
}

const STORAGE_KEY = '15-11-cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private productService = inject(ProductService);

  items = signal<CartItem[]>(this.loadFromStorage());

  // drawer open/close lives here so the header, product page and
  // product cards can all open the same drawer
  drawerOpen = signal(false);

  // total number of pieces in the bag (for the header badge)
  count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));

  // bag total in rupees, before any shipping
  subtotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.product.price * item.quantity, 0),
  );

  add(product: Product, size: string, quantity = 1): void {
    this.items.update(items => {
      const existing = items.find(item => item.product.id === product.id && item.size === size);
      if (existing) {
        // already in the bag in this size — just bump the quantity
        return items.map(item =>
          item === existing ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [...items, { product, size, quantity }];
    });
    this.saveToStorage();
  }

  remove(productId: number, size: string): void {
    this.items.update(items =>
      items.filter(item => !(item.product.id === productId && item.size === size)),
    );
    this.saveToStorage();
  }

  // quantity can never go below 1 from here — removing is a separate button
  updateQuantity(productId: number, size: string, quantity: number): void {
    const safeQty = Math.max(1, quantity);
    this.items.update(items =>
      items.map(item =>
        item.product.id === productId && item.size === size
          ? { ...item, quantity: safeQty }
          : item,
      ),
    );
    this.saveToStorage();
  }

  clear(): void {
    this.items.set([]);
    this.saveToStorage();
  }

  openDrawer(): void {
    this.drawerOpen.set(true);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  private loadFromStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const saved = JSON.parse(raw) as SavedItem[];
      const items: CartItem[] = [];
      for (const entry of saved) {
        const product = this.productService.getProducts().find(p => p.id === entry.id);
        // skip anything that no longer exists in the catalogue
        if (product && entry.quantity > 0) {
          items.push({ product, size: entry.size, quantity: entry.quantity });
        }
      }
      return items;
    } catch {
      // corrupted storage should never break the page — start with an empty bag
      return [];
    }
  }

  private saveToStorage(): void {
    try {
      const saved: SavedItem[] = this.items().map(item => ({
        id: item.product.id,
        size: item.size,
        quantity: item.quantity,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // storage full / private mode — the bag still works for this session
    }
  }
}
