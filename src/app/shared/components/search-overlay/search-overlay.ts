import {
  Component, computed, ElementRef, HostListener, inject, input, output, signal, viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { formatINR, Product } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';

// Search panel that drops down from the header. Typing filters the
// catalogue live for instant suggestions; Enter opens the full
// search results page.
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
  popular = ['pashmina', 'kurta', 'jewellery', 'watch', 'blazer'];

  private searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  // live matches on product name or category, case-insensitive.
  // capped at 6 so the panel stays short on mobile.
  results = computed<Product[]>(() => this.productService.searchLocal(this.query(), 6));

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
    void this.router.navigate(['/product', product.slug]);
  }

  // Enter (or "see all") = the search results page, query in the URL
  submitSearch(): void {
    const q = this.query().trim();
    this.close();
    void this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }

  searchWord(word: string): void {
    this.close();
    void this.router.navigate(['/search'], { queryParams: { q: word } });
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
