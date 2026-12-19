import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FREE_SHIPPING_ABOVE } from '../../core/config';
import { formatINR } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { CartItem, CartService } from '../../core/services/cart.service';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { RecentlyViewedService } from '../../core/services/recently-viewed.service';

@Component({
  selector: 'app-cart',
  imports: [FormsModule, RouterLink, ProductCard],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  cart = inject(CartService);
  auth = inject(AuthService);
  private recentlyViewed = inject(RecentlyViewedService);

  freeShippingAbove = FREE_SHIPPING_ABOVE;
  couponCode = signal('');
  applyingCoupon = signal(false);
  couponError = signal('');

  recent = this.recentlyViewed.products().slice(0, 4);

  money(amount: number): string {
    return formatINR(amount);
  }

  lineTotal(item: CartItem): string {
    return formatINR(item.unitPrice * item.quantity);
  }

  changeQty(item: CartItem, by: number): void {
    this.cart.updateQuantity(item, item.quantity + by);
  }

  async applyCoupon(): Promise<void> {
    const code = this.couponCode().trim();
    if (!code) {
      this.couponError.set('Enter a coupon code first.');
      return;
    }
    this.applyingCoupon.set(true);
    this.couponError.set('');
    const ok = await this.cart.validateCoupon(code);
    this.applyingCoupon.set(false);
    if (ok) this.couponCode.set('');
  }

  retrySync(): void {
    void this.cart.loadServerCart();
  }
}
