import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private productService = inject(ProductService);
  private router = inject(Router);

  categories = this.productService.getCategories();

  // mobile menu open/close state
  menuOpen = signal(false);
  // the thin offers bar hides once you start scrolling down
  scrolled = signal(false);

  offers: string[] = [
    'Free shipping above ₹999',
    'New arrivals every Friday',
    'Handcrafted in Kashmir',
    'Authentic certified products',
    'Exclusive member pricing',
  ];

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  toggleMenu(): void {
    this.menuOpen.update(v => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  shopCategory(slug: string): void {
    this.closeMenu();
    this.router.navigate(['/shop'], { queryParams: { category: slug } });
  }
}
