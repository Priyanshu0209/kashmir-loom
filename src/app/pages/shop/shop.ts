import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { discountPercent, Product, SortOption } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';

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

  activeCategory = signal<string>('all');
  searchText = signal('');
  sortBy = signal<SortOption>('featured');
  maxPrice = signal<number>(6000);

  constructor() {
    // header/footer category links land here with ?category=shawls etc.,
    // and the header search lands here with ?q=shawl when Enter is pressed
    this.route.queryParamMap.subscribe(params => {
      this.activeCategory.set(params.get('category') ?? 'all');
      this.searchText.set(params.get('q') ?? '');
    });
  }

  filtered = computed<Product[]>(() => {
    let list = this.productService.getProducts();

    const cat = this.activeCategory();
    if (cat !== 'all') list = list.filter(p => p.category === cat);

    const q = this.searchText().trim().toLowerCase();
    if (q) {
      // match the product name or its category, so "shawl" and
      // "shawls" both find the shawls
      list = list.filter(p => {
        const categoryName = this.productService.getCategory(p.category)?.name ?? '';
        return p.name.toLowerCase().includes(q)
          || p.category.includes(q)
          || categoryName.toLowerCase().includes(q);
      });
    }

    list = list.filter(p => p.price <= this.maxPrice());

    switch (this.sortBy()) {
      case 'price-asc':  return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc': return [...list].sort((a, b) => b.price - a.price);
      case 'discount':   return [...list].sort((a, b) => discountPercent(b) - discountPercent(a));
      case 'rating':     return [...list].sort((a, b) => b.rating - a.rating);
      default:           return list; // featured = catalogue order
    }
  });

  heading = computed(() => {
    const cat = this.activeCategory();
    if (cat === 'all') return 'Shop All Products';
    return this.productService.getCategory(cat)?.name ?? 'Shop';
  });

  pickCategory(slug: string): void {
    // keep the URL shareable so a filtered view can be copied/bookmarked;
    // merge so an active ?q= search is not lost when switching category
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: slug },
      queryParamsHandling: 'merge',
    });
  }

  clearFilters(): void {
    this.searchText.set('');
    this.maxPrice.set(6000);
    this.sortBy.set('featured');
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: 'all', q: null },
      queryParamsHandling: 'merge',
    });
  }
}
