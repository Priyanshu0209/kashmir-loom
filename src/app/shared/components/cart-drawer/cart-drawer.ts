import { Component, computed, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FREE_SHIPPING_ABOVE } from '../../../core/config';
import { formatINR } from '../../../core/models/product.model';
import { CartItem, CartService } from '../../../core/services/cart.service';

// Slide-in bag drawer, same pattern as the mobile menu in the header
// but coming in from the right side. Checkout itself lives on the
// /checkout page — the drawer just previews the bag.
@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink],
  templateUrl: './cart-drawer.html',
  styleUrl: './cart-drawer.scss',
})
export class CartDrawer {
  cart = inject(CartService);

  freeShippingAbove = FREE_SHIPPING_ABOVE;
  subtotalText = computed(() => formatINR(this.cart.subtotal()));
  amountForFreeShippingText = computed(() => formatINR(this.cart.amountForFreeShipping()));

  lineTotal(item: CartItem): string {
    return formatINR(item.unitPrice * item.quantity);
  }

  unitPrice(item: CartItem): string {
    return formatINR(item.unitPrice);
  }

  changeQty(item: CartItem, by: number): void {
    this.cart.updateQuantity(item, item.quantity + by);
  }

  removeItem(item: CartItem): void {
    this.cart.remove(item);
  }

  close(): void {
    this.cart.closeDrawer();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.cart.drawerOpen()) this.close();
  }
}
