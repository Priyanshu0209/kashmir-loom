import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { discountPercent, formatINR, Product, starRow } from '../../../core/models/product.model';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Reveal } from '../../directives/reveal';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, Reveal],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private toast = inject(ToastService);

  product = input.required<Product>();

  // if the stock photo fails to load, the card falls back to its palette tint
  imgFailed = signal(false);

  discount = computed(() => discountPercent(this.product()));
  price = computed(() => formatINR(this.product().price));
  mrp = computed(() => formatINR(this.product().mrp));
  // first letters of the product name — only shown if the photo fails
  monogram = computed(() => this.product().name.split(' ').slice(0, 2).map(w => w[0]).join(''));
  wishlisted = computed(() => this.wishlist.has(this.product().slug));
  // only claim out-of-stock when the API actually told us the stock
  outOfStock = computed(() => {
    const p = this.product();
    if (p.stock != null) return p.stock <= 0;
    if (p.variants?.length) return p.variants.every(v => v.stock <= 0);
    return false;
  });

  toggleWishlist(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.wishlist.toggle(this.product());
  }

  // quick add from the card itself — first available size, and don't
  // open the product page (the card click still does that)
  addToBag(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const p = this.product();
    const size = p.sizes.find(s => p.variants?.find(v => v.size === s)?.stock !== 0) ?? p.sizes[0];
    this.cart.add(p, size);
    this.toast.success(`${p.name} added to your bag.`);
    this.cart.openDrawer();
  }

  stars(rating: number): string {
    return starRow(rating);
  }
}
