import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Category } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';
import { Reveal } from '../../directives/reveal';

@Component({
  selector: 'app-category-grid',
  imports: [Reveal],
  templateUrl: './category-grid.html',
  styleUrl: './category-grid.scss',
})
export class CategoryGrid implements OnInit {
  private productService = inject(ProductService);
  private router = inject(Router);

  // start from the built-in list so the grid paints instantly,
  // then swap in the API version when it answers
  categories = signal<Category[]>(this.productService.getCategories());

  // slugs whose photo failed to load — those tiles fall back to the palette tint
  failedImages = signal<Set<string>>(new Set());

  ngOnInit(): void {
    this.productService.getCategoriesAsync().subscribe(res => {
      if (res.fromApi && res.items.length > 0) this.categories.set(res.items);
    });
  }

  openCategory(slug: string): void {
    void this.router.navigate(['/category', slug]);
  }

  count(cat: Category): number {
    return cat.productCount ?? this.productService.countByCategory(cat.slug);
  }

  onImgError(slug: string): void {
    this.failedImages.update(set => new Set(set).add(slug));
  }

  initials(name: string): string {
    return name.slice(0, 2).toUpperCase();
  }
}
