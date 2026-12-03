import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { Reveal } from '../../directives/reveal';

@Component({
  selector: 'app-category-grid',
  imports: [Reveal],
  templateUrl: './category-grid.html',
  styleUrl: './category-grid.scss',
})
export class CategoryGrid {
  private productService = inject(ProductService);
  private router = inject(Router);

  categories = this.productService.getCategories();

  // slugs whose photo failed to load — those tiles fall back to the palette tint
  failedImages = signal<Set<string>>(new Set());

  openCategory(slug: string): void {
    this.router.navigate(['/shop'], { queryParams: { category: slug } });
  }

  count(slug: string): number {
    return this.productService.countByCategory(slug);
  }

  onImgError(slug: string): void {
    this.failedImages.update(set => new Set(set).add(slug));
  }

  initials(name: string): string {
    return name.slice(0, 2).toUpperCase();
  }
}
