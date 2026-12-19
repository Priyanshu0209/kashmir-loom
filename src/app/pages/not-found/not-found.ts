import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';

/** A proper 404: search box, popular categories, and a way home. */
@Component({
  selector: 'app-not-found',
  imports: [FormsModule, RouterLink],
  templateUrl: './not-found.html',
  styleUrl: './not-found.scss',
})
export class NotFound {
  private productService = inject(ProductService);
  private router = inject(Router);

  query = signal('');
  popularCategories = this.productService.getCategories().slice(0, 6);

  submit(): void {
    const q = this.query().trim();
    void this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }
}
