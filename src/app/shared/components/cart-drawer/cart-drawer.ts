import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatINR } from '../../../core/models/product.model';
import { CartItem, CartService } from '../../../core/services/cart.service';

// Slide-in bag drawer, same pattern as the mobile menu in the header
// but coming in from the right side.
@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink],
  templateUrl: './cart-drawer.html',
  styleUrl: './cart-drawer.scss',
})
export class CartDrawer {
  cart = inject(CartService);

  // shown after clicking checkout — there is no payment backend in
  // this assignment, so I just confirm the order and empty the bag
  orderPlaced = signal(false);

  // free shipping above ₹999, same as the offer bar says
  freeShippingAbove = 999;
  amountForFreeShipping = computed(() =>
    Math.max(0, this.freeShippingAbove - this.cart.subtotal()),
  );

  subtotalText = computed(() => formatINR(this.cart.subtotal()));
  amountForFreeShippingText = computed(() => formatINR(this.amountForFreeShipping()));

  lineTotal(item: CartItem): string {
    return formatINR(item.product.price * item.quantity);
  }

  unitPrice(item: CartItem): string {
    return formatINR(item.product.price);
  }

  changeQty(item: CartItem, by: number): void {
    this.cart.updateQuantity(item.product.id, item.size, item.quantity + by);
  }

  removeItem(item: CartItem): void {
    this.cart.remove(item.product.id, item.size);
  }

  checkout(): void {
    this.cart.clear();
    this.orderPlaced.set(true);
  }

  close(): void {
    this.cart.closeDrawer();
    // reset the confirmation so the next open shows the bag normally
    this.orderPlaced.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.cart.drawerOpen()) this.close();
  }
}
