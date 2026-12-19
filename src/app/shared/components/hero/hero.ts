import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatINR, Product } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-hero',
  imports: [RouterLink],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero implements OnInit {
  private productService = inject(ProductService);

  // the shop opens with one real piece and the man who made it,
  // not a banner. Local catalogue first so it paints instantly,
  // then the API copy replaces it when it arrives.
  piece = signal<Product | undefined>(this.productService.getProduct('kashmiri-pashmina-shawl'));
  imgFailed = signal(false);

  price = () => formatINR(this.piece()?.price ?? 4499);
  mrp = () => formatINR(this.piece()?.mrp ?? 11999);

  ngOnInit(): void {
    this.productService.getProductDetail('kashmiri-pashmina-shawl').subscribe(res => {
      if (res.product) this.piece.set(res.product);
    });
  }
}
