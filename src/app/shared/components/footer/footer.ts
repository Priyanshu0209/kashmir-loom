import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  private productService = inject(ProductService);
  auth = inject(AuthService);

  year = new Date().getFullYear();
  topCategories = this.productService.getCategories().slice(0, 7);
}
