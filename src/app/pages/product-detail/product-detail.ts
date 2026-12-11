import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { discountPercent, formatINR, Product } from '../../core/models/product.model';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { SectionHeading } from '../../shared/components/section-heading/section-heading';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, ProductCard, SectionHeading],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  private productService = inject(ProductService);
  private cart = inject(CartService);
  private route = inject(ActivatedRoute);

  product = signal<Product | undefined>(undefined);
  selectedSize = signal<string>('');
  quantity = signal(1);
  added = signal(false);
  imgFailed = signal(false);

  constructor() {
    // re-run when moving between products via "related" cards
    this.route.paramMap.subscribe(params => {
      const found = this.productService.getProduct(params.get('slug') ?? '');
      this.product.set(found);
      this.selectedSize.set(found?.sizes[0] ?? '');
      this.quantity.set(1);
      this.added.set(false);
      this.imgFailed.set(false);
      window.scrollTo({ top: 0 });
    });
  }

  categoryName = computed(() => {
    const p = this.product();
    return p ? (this.productService.getCategory(p.category)?.name ?? '') : '';
  });

  discount = computed(() => {
    const p = this.product();
    return p ? discountPercent(p) : 0;
  });

  price = computed(() => formatINR(this.product()?.price ?? 0));
  mrp = computed(() => formatINR(this.product()?.mrp ?? 0));
  total = computed(() => formatINR((this.product()?.price ?? 0) * this.quantity()));

  related = computed(() => {
    const p = this.product();
    return p ? this.productService.getRelated(p) : [];
  });

  monogram = computed(() => {
    const p = this.product();
    return p ? p.name.split(' ').slice(0, 2).map(w => w[0]).join('') : '';
  });

  changeQty(by: number): void {
    this.quantity.update(q => Math.min(5, Math.max(1, q + by)));
  }

  addToBag(): void {
    const p = this.product();
    if (!p) return;
    // add with the size the user picked, then slide the bag open
    this.cart.add(p, this.selectedSize(), this.quantity());
    this.added.set(true);
    this.cart.openDrawer();
  }

  stars(rating: number): string {
    const full = Math.round(rating);
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }
}
