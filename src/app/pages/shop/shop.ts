import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest } from 'rxjs';
import { Product, SortOption } from '../../core/models/product.model';
import { ProductQuery, ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';

interface ShopFilters {
  category: string;
  search: string;
  minPrice: number | null;
  maxPrice: number | null;
  minRating: number | null;
  inStock: boolean;
  sort: SortOption;
  page: number;
}

const DEFAULT_FILTERS: ShopFilters = {
  category: 'all', search: '', minPrice: null, maxPrice: null,
  minRating: null, inStock: false, sort: 'featured', page: 1,
};
const PAGE_SIZE = 12;

/**
 * Shop + category landing page (same component; /category/:slug
 * pre-selects the category). Every filter lives in the URL query
 * string, so a filtered view can be shared, bookmarked and survives
 * the back button. Products come from the API with the built-in
 * catalogue as fallback — see ProductService.
 */
@Component({
  selector: 'app-shop',
  imports: [FormsModule, RouterLink, ProductCard, PerksStrip],
  templateUrl: './shop.html',
  styleUrl: './shop.scss',
})
export class Shop {
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  categories = this.productService.getCategories();

  filters = signal<ShopFilters>({ ...DEFAULT_FILTERS });
  products = signal<Product[]>([]);
  total = signal(0);
  totalPages = signal(1);
  loading = signal(true);
  fromApi = signal(true);
  filtersOpen = signal(false);

  // the search box edits locally and writes to the URL after a pause,
  // so typing does not spam history entries
  searchInput = signal('');
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  heading = computed(() => {
    const cat = this.filters().category;
    if (cat === 'all') return 'Shop All Products';
    return this.productService.getCategory(cat)?.name ?? 'Shop';
  });
  subheading = computed(() => {
    const cat = this.productService.getCategory(this.filters().category);
    return cat?.blurb ?? 'Handcrafted in Kashmir · Free shipping above ₹999 · Easy 7-day exchange';
  });
  activeFilterCount = computed(() => {
    const f = this.filters();
    return [
      f.category !== 'all', !!f.search, f.minPrice != null, f.maxPrice != null,
      f.minRating != null, f.inStock, f.sort !== 'featured',
    ].filter(Boolean).length;
  });
  pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1),
  );

  constructor() {
    // URL is the source of truth: /category/:slug plus ?search=&sort=...
    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
      const filters: ShopFilters = {
        category: params.get('slug') ?? query.get('category') ?? 'all',
        search: query.get('search') ?? query.get('q') ?? '',
        minPrice: numberOrNull(query.get('minPrice')),
        maxPrice: numberOrNull(query.get('maxPrice')),
        minRating: numberOrNull(query.get('minRating')),
        inStock: query.get('inStock') === 'true',
        sort: (query.get('sort') as SortOption) || 'featured',
        page: Math.max(1, Number(query.get('page')) || 1),
      };
      this.filters.set(filters);
      this.searchInput.set(filters.search);
      this.load(filters);
    });
  }

  private load(filters: ShopFilters): void {
    this.loading.set(true);
    const query: ProductQuery = {
      search: filters.search || undefined,
      category: filters.category !== 'all' ? filters.category : undefined,
      minPrice: filters.minPrice ?? undefined,
      maxPrice: filters.maxPrice ?? undefined,
      minRating: filters.minRating ?? undefined,
      inStock: filters.inStock || undefined,
      sort: filters.sort,
      page: filters.page,
      limit: PAGE_SIZE,
    };
    this.productService.listProducts(query).subscribe(res => {
      this.products.set(res.items);
      this.total.set(res.total);
      this.totalPages.set(res.totalPages);
      this.fromApi.set(res.fromApi);
      this.loading.set(false);
    });
  }

  /** Write filter changes to the URL; the subscription above reloads. */
  private updateUrl(changes: Partial<ShopFilters>, replace = false): void {
    const next = { ...this.filters(), ...changes };
    // any filter change (other than paging itself) goes back to page 1
    if (!('page' in changes)) next.page = 1;
    const queryParams: Record<string, string | number | null> = {
      category: next.category !== 'all' ? next.category : null,
      search: next.search || null,
      q: null, // retire the old ?q= spelling
      minPrice: next.minPrice,
      maxPrice: next.maxPrice,
      minRating: next.minRating,
      inStock: next.inStock ? 'true' : null,
      sort: next.sort !== 'featured' ? next.sort : null,
      page: next.page > 1 ? next.page : null,
    };
    // category lives in the path on /category/:slug, in the query on /shop
    const onCategoryRoute = !!this.route.snapshot.paramMap.get('slug');
    if (onCategoryRoute && next.category !== 'all') {
      void this.router.navigate(['/category', next.category], { queryParams, replaceUrl: replace });
    } else {
      void this.router.navigate(['/shop'], { queryParams, replaceUrl: replace });
    }
  }

  pickCategory(slug: string): void {
    this.filtersOpen.set(false);
    this.updateUrl({ category: slug });
  }

  onSearchInput(value: string): void {
    this.searchInput.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.updateUrl({ search: value.trim() }, true), 450);
  }

  setMinPrice(value: string): void {
    this.updateUrl({ minPrice: value === '' ? null : Math.max(0, Number(value)) });
  }

  setMaxPrice(value: string): void {
    this.updateUrl({ maxPrice: value === '' ? null : Math.max(0, Number(value)) });
  }

  setRating(value: number | null): void {
    this.updateUrl({ minRating: value });
  }

  setInStock(checked: boolean): void {
    this.updateUrl({ inStock: checked });
  }

  setSort(value: SortOption): void {
    this.updateUrl({ sort: value });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.updateUrl({ page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  clearFilters(): void {
    this.filtersOpen.set(false);
    void this.router.navigate(['/shop'], { queryParams: {} });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.filtersOpen.set(false);
  }
}

function numberOrNull(value: string | null): number | null {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
