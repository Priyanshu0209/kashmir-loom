import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { discountPercent, formatINR, Product, starRow } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';

@Component({
  selector: 'app-wishlist',
  imports: [FormsModule, RouterLink],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.scss',
})
export class Wishlist {
  wishlist = inject(WishlistService);
  auth = inject(AuthService);
  private cart = inject(CartService);
  private toast = inject(ToastService);

  /** Chosen size per product slug, for "move to bag". */
  chosenSize = signal<Record<string, string>>({});
  failedImages = signal<Set<string>>(new Set());

  sizeFor(product: Product): string {
    const saved = this.wishlist.savedSize(product.slug);
    return this.chosenSize()[product.slug]
      ?? (saved && product.sizes.includes(saved) ? saved : undefined)
      ?? product.sizes[0] ?? 'One Size';
  }

  pickSize(product: Product, size: string): void {
    this.chosenSize.update(map => ({ ...map, [product.slug]: size }));
  }

  moveToBag(product: Product): void {
    this.cart.add(product, this.sizeFor(product));
    this.wishlist.remove(product, true);
    this.toast.success(`${product.name} moved to your bag.`);
    this.cart.openDrawer();
  }

  money(amount: number): string {
    return formatINR(amount);
  }

  discount(product: Product): number {
    return discountPercent(product);
  }

  stars(rating: number): string {
    return starRow(rating);
  }

  onImgError(slug: string): void {
    this.failedImages.update(set => new Set(set).add(slug));
  }

  retrySync(): void {
    void this.wishlist.loadFromServer();
  }
}
