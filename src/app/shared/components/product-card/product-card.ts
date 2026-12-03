import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { discountPercent, formatINR, Product } from '../../../core/models/product.model';
import { Reveal } from '../../directives/reveal';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, Reveal],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  product = input.required<Product>();

  wishlisted = signal(false);
  // if the stock photo fails to load, the card falls back to its palette tint
  imgFailed = signal(false);

  discount = computed(() => discountPercent(this.product()));
  price = computed(() => formatINR(this.product().price));
  mrp = computed(() => formatINR(this.product().mrp));
  // first letters of the product name — only shown if the photo fails
  monogram = computed(() => this.product().name.split(' ').slice(0, 2).map(w => w[0]).join(''));

  toggleWishlist(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.wishlisted.update(v => !v);
  }

  stars(rating: number): string {
    const full = Math.round(rating);
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }
}
