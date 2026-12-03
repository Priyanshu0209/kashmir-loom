import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  private productService = inject(ProductService);
  private router = inject(Router);

  year = new Date().getFullYear();
  topCategories = this.productService.getCategories().slice(0, 7);

  shopCategory(slug: string): void {
    this.router.navigate(['/shop'], { queryParams: { category: slug } });
  }
}
