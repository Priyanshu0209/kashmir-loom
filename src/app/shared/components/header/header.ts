import { Component, HostListener, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { SearchOverlay } from '../search-overlay/search-overlay';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, SearchOverlay],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private productService = inject(ProductService);
  private router = inject(Router);
  cart = inject(CartService);
  wishlist = inject(WishlistService);
  auth = inject(AuthService);

  categories = this.productService.getCategories();

  // mobile menu open/close state
  menuOpen = signal(false);
  // search panel open/close state
  searchOpen = signal(false);

  private searchOverlay = viewChild(SearchOverlay);
  // the thin offers bar hides once you start scrolling down
  scrolled = signal(false);

  offers: string[] = [
    'Free shipping above ₹999',
    'Cash on Delivery available',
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
    if (slug === 'all') {
      void this.router.navigate(['/shop']);
    } else {
      void this.router.navigate(['/category', slug]);
    }
  }

  openSearch(): void {
    this.closeMenu();
    this.searchOpen.set(true);
    this.searchOverlay()?.focusInput();
  }

  openBag(): void {
    this.closeMenu();
    this.cart.openDrawer();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenu();
  }
}
