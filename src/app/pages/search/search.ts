import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/components/product-card/product-card';

/**
 * Search results page — the header search overlay lands here, and
 * the query lives in the URL (?q=shawl) so results can be shared.
 */
@Component({
  selector: 'app-search',
  imports: [FormsModule, RouterLink, ProductCard],
  templateUrl: './search.html',
  styleUrl: './search.scss',
})
export class Search {
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  query = signal('');
  inputText = signal('');
  results = signal<Product[]>([]);
  total = signal(0);
  page = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  loadingMore = signal(false);
  fromApi = signal(true);
  searched = signal(false);

  popularCategories = this.productService.getCategories().slice(0, 6);
  suggestions = ['pashmina', 'kurta', 'jewellery', 'watch', 'shawl', 'blazer'];

  constructor() {
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q') ?? params.get('search') ?? '';
      this.query.set(q);
      this.inputText.set(q);
      if (q.trim()) {
        this.load(1, false);
      } else {
        this.results.set([]);
        this.total.set(0);
        this.searched.set(false);
      }
    });
  }

  submit(): void {
    const q = this.inputText().trim();
    void this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }

  loadMore(): void {
    if (this.page() < this.totalPages()) this.load(this.page() + 1, true);
  }

  private load(page: number, append: boolean): void {
    if (append) this.loadingMore.set(true);
    else this.loading.set(true);
    this.productService
      .listProducts({ search: this.query().trim(), page, limit: 12 })
      .subscribe(res => {
        this.results.set(append ? [...this.results(), ...res.items] : res.items);
        this.total.set(res.total);
        this.page.set(res.page);
        this.totalPages.set(res.totalPages);
        this.fromApi.set(res.fromApi);
        this.searched.set(true);
        this.loading.set(false);
        this.loadingMore.set(false);
      });
  }
}
