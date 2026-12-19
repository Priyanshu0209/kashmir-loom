import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { discountPercent, formatINR, Product, starRow } from '../../core/models/product.model';
import { Review } from '../../core/models/shop.model';
import { errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { RecentlyViewedService } from '../../core/services/recently-viewed.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { SectionHeading } from '../../shared/components/section-heading/section-heading';

interface GalleryView {
  image: string;
  /** Honest caption: whose photo this actually is */
  caption: string;
  /** Set when the photo belongs to a different product in the collection */
  slug?: string;
}

/**
 * Product page. Loads from the API with the built-in catalogue as
 * fallback, so it works on the public site today and gains live
 * stock + reviews the moment the backend is hosted.
 */
@Component({
  selector: 'app-product-detail',
  imports: [DatePipe, FormsModule, RouterLink, ProductCard, SectionHeading],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  private productService = inject(ProductService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private recentlyViewed = inject(RecentlyViewedService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  auth = inject(AuthService);

  product = signal<Product | undefined>(undefined);
  loading = signal(true);
  fromApi = signal(true);
  related = signal<Product[]>([]);
  recent = signal<Product[]>([]);

  selectedSize = signal('');
  quantity = signal(1);
  added = signal(false);
  imgFailed = signal(false);

  // gallery: the product's own photo first, then clearly-labelled
  // photos from the same collection (never passed off as this product)
  gallery = signal<GalleryView[]>([]);
  activeView = signal(0);
  zoomed = signal(false);
  zoomOrigin = signal('50% 50%');

  // pincode delivery estimate
  pincode = signal('');
  pincodeError = signal('');
  deliveryEstimate = signal('');

  // reviews
  reviews = signal<Review[]>([]);
  reviewsLoading = signal(false);
  reviewsError = signal('');
  reviewRating = signal(5);
  reviewTitle = signal('');
  reviewComment = signal('');
  reviewError = signal('');
  postingReview = signal(false);

  constructor() {
    // re-run when moving between products via related/recent cards
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug') ?? '';
      this.loadProduct(slug);
    });
  }

  private loadProduct(slug: string): void {
    this.loading.set(true);
    this.product.set(undefined);
    this.added.set(false);
    this.imgFailed.set(false);
    this.zoomed.set(false);
    this.activeView.set(0);
    this.deliveryEstimate.set('');
    this.pincodeError.set('');
    window.scrollTo({ top: 0 });

    this.productService.getProductDetail(slug).subscribe(res => {
      this.loading.set(false);
      this.fromApi.set(res.fromApi);
      const product = res.product;
      this.product.set(product);
      if (!product) return;

      // pick the first size that is actually in stock
      const firstAvailable = product.sizes.find(size => this.stockFor(product, size) !== 0);
      this.selectedSize.set(firstAvailable ?? product.sizes[0] ?? 'One Size');
      this.quantity.set(1);
      this.recentlyViewed.record(product.slug);
      this.recent.set(this.recentlyViewed.products(product.slug).slice(0, 4));
      this.loadRelated(product);
      this.loadReviews(product.slug);
    });
  }

  private loadRelated(product: Product): void {
    this.productService.getRelatedAsync(product, 4).subscribe(res => {
      this.related.set(res.items);
      // gallery thumbnails: own photo + collection photos, labelled
      this.gallery.set([
        { image: product.image, caption: product.name },
        ...res.items.slice(0, 3).map(item => ({
          image: item.image,
          caption: `Also in this collection: ${item.name}`,
          slug: item.slug,
        })),
      ]);
    });
  }

  private loadReviews(slug: string): void {
    this.reviewsLoading.set(true);
    this.reviewsError.set('');
    this.productService.getReviews(slug).subscribe({
      next: list => {
        this.reviews.set(list);
        this.reviewsLoading.set(false);
      },
      error: err => {
        this.reviewsLoading.set(false);
        this.reviewsError.set(errorMessage(err));
      },
    });
  }

  // ---- derived display values ---------------------------------------

  categoryName = computed(() => {
    const p = this.product();
    return p ? (this.productService.getCategory(p.category)?.name ?? p.category) : '';
  });
  discount = computed(() => {
    const p = this.product();
    return p ? discountPercent(p) : 0;
  });
  price = computed(() => formatINR(this.product()?.price ?? 0));
  mrp = computed(() => formatINR(this.product()?.mrp ?? 0));
  total = computed(() => formatINR((this.product()?.price ?? 0) * this.quantity()));
  monogram = computed(() => {
    const p = this.product();
    return p ? p.name.split(' ').slice(0, 2).map(w => w[0]).join('') : '';
  });
  wishlisted = computed(() => {
    const p = this.product();
    return !!p && this.wishlist.has(p.slug);
  });
  selectedStock = computed(() => {
    const p = this.product();
    return p ? this.stockFor(p, this.selectedSize()) : undefined;
  });
  outOfStock = computed(() => this.selectedStock() === 0);
  maxQuantity = computed(() => {
    const stock = this.selectedStock();
    return stock != null ? Math.max(1, Math.min(10, stock)) : 10;
  });
  activeImage = computed(() => this.gallery()[this.activeView()]?.image ?? this.product()?.image ?? '');
  activeCaption = computed(() => this.gallery()[this.activeView()]?.caption ?? '');

  /** Stock for one size, or undefined when we honestly do not know. */
  stockFor(product: Product, size: string): number | undefined {
    return product.variants?.find(v => v.size === size)?.stock;
  }

  stars(rating: number): string {
    return starRow(rating);
  }

  // ---- gallery zoom ---------------------------------------------------

  onMediaMove(event: MouseEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    this.zoomOrigin.set(`${x}% ${y}%`);
  }

  toggleZoom(): void {
    this.zoomed.update(v => !v);
  }

  pickView(index: number): void {
    this.activeView.set(index);
    this.imgFailed.set(false);
    this.zoomed.set(false);
  }

  // ---- buying ---------------------------------------------------------

  changeQty(by: number): void {
    this.quantity.update(q => Math.min(this.maxQuantity(), Math.max(1, q + by)));
  }

  pickSize(size: string): void {
    this.selectedSize.set(size);
    this.quantity.set(1);
    this.added.set(false);
  }

  addToBag(openDrawer = true): void {
    const p = this.product();
    if (!p || this.outOfStock()) return;
    this.cart.add(p, this.selectedSize(), this.quantity());
    this.added.set(true);
    this.toast.success(`${p.name} (${this.selectedSize()}) added to your bag.`);
    if (openDrawer) this.cart.openDrawer();
  }

  buyNow(): void {
    const p = this.product();
    if (!p || this.outOfStock()) return;
    this.cart.add(p, this.selectedSize(), this.quantity());
    // checkout is behind sign-in; the guard adds the returnUrl
    void this.router.navigate(['/checkout']);
  }

  toggleWishlist(): void {
    const p = this.product();
    if (p) this.wishlist.toggle(p);
  }

  // ---- pincode estimate -------------------------------------------------

  checkPincode(): void {
    const pin = this.pincode().trim();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      this.pincodeError.set('Enter a valid 6-digit PIN code.');
      this.deliveryEstimate.set('');
      return;
    }
    this.pincodeError.set('');
    // honest estimate: our usual 3-5 working-day window, as dates
    const from = addDays(new Date(), 3);
    const to = addDays(new Date(), 5);
    const format = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    this.deliveryEstimate.set(
      `Estimated delivery to ${pin}: ${format(from)} – ${format(to)}. ` +
      'This is an estimate; the confirmed date is shown after you order.',
    );
  }

  // ---- writing a review ---------------------------------------------------

  submitReview(): void {
    const p = this.product();
    if (!p) return;
    const comment = this.reviewComment().trim();
    if (comment.length < 4) {
      this.reviewError.set('Please write a few words about the product.');
      return;
    }
    this.postingReview.set(true);
    this.reviewError.set('');
    this.productService
      .postReview(p.slug, this.reviewRating(), this.reviewTitle().trim(), comment)
      .subscribe({
        next: review => {
          this.reviews.update(list => [review, ...list]);
          this.reviewTitle.set('');
          this.reviewComment.set('');
          this.reviewRating.set(5);
          this.postingReview.set(false);
          this.toast.success('Thank you — your review is live.');
        },
        error: err => {
          this.postingReview.set(false);
          this.reviewError.set(errorMessage(err));
        },
      });
  }
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}
