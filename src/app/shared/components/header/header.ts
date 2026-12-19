import { Component, HostListener, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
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
  // Which category the shopper is browsing, so the strip highlights
  // that one instead of always lighting up "All".
  activeCategory = signal<string>('all');

  constructor() {
    const sync = (url: string) => {
      const match = url.match(/^\/category\/([^/?#]+)/);
      const query = url.match(/[?&]category=([^&#]+)/);
      this.activeCategory.set(match ? decodeURIComponent(match[1]) : query ? decodeURIComponent(query[1]) : 'all');
    };
    sync(this.router.url);
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => sync(e.urlAfterRedirects));
  }

  // mobile menu open/close state
  menuOpen = signal(false);
  // search panel open/close state
  searchOpen = signal(false);

  private searchOverlay = viewChild(SearchOverlay);
  // the thin offers bar hides once you start scrolling down
  scrolled = signal(false);

  offers: string[] = [
    'Every piece carries its maker\'s name',
    'Free shipping above ₹999',
    'Cash on Delivery available',
    'Loom to Door, across India',
    'New pieces every Friday',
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
