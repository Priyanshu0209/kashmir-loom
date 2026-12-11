import {
  Component, computed, ElementRef, HostListener, inject, input, output, signal, viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { formatINR, Product } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';

// Search panel that drops down from the header. Typing filters the
// catalogue live; Enter opens the shop page with the search applied.
@Component({
  selector: 'app-search-overlay',
  imports: [FormsModule],
  templateUrl: './search-overlay.html',
  styleUrl: './search-overlay.scss',
})
export class SearchOverlay {
  private productService = inject(ProductService);
  private router = inject(Router);

  open = input(false);
  closed = output<void>();

  query = signal('');

  private searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  // live matches on product name or category, case-insensitive.
  // capped at 6 so the panel stays short on mobile.
  results = computed<Product[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [];
    return this.productService.getProducts()
      .filter(p => {
        const categoryName = this.productService.getCategory(p.category)?.name ?? '';
        return p.name.toLowerCase().includes(q)
          || p.category.includes(q)
          || categoryName.toLowerCase().includes(q);
      })
      .slice(0, 6);
  });

  price(product: Product): string {
    return formatINR(product.price);
  }

  categoryName(product: Product): string {
    return this.productService.getCategory(product.category)?.name ?? '';
  }

  // called by the header right after opening, so the user can just type
  focusInput(): void {
    setTimeout(() => this.searchInput()?.nativeElement.focus());
  }

  openProduct(product: Product): void {
    this.close();
    this.router.navigate(['/product', product.slug]);
  }

  // Enter = see everything on the shop page with this search applied
  submitSearch(): void {
    const q = this.query().trim();
    this.close();
    this.router.navigate(['/shop'], { queryParams: q ? { q } : {} });
  }

  close(): void {
    this.query.set('');
    this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.close();
  }
}
