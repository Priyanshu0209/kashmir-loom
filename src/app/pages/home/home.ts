import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { RecentlyViewedService } from '../../core/services/recently-viewed.service';
import { Hero } from '../../shared/components/hero/hero';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';
import { CategoryGrid } from '../../shared/components/category-grid/category-grid';
import { ProductCard } from '../../shared/components/product-card/product-card';
import { SectionHeading } from '../../shared/components/section-heading/section-heading';
import { LookbookBanner } from '../../shared/components/lookbook-banner/lookbook-banner';
import { Testimonials } from '../../shared/components/testimonials/testimonials';
import { NewsletterCta } from '../../shared/components/newsletter-cta/newsletter-cta';
import { Reveal } from '../../shared/directives/reveal';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Hero, PerksStrip, CategoryGrid, ProductCard, SectionHeading, LookbookBanner, Testimonials, NewsletterCta, Reveal],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private productService = inject(ProductService);
  private recentlyViewed = inject(RecentlyViewedService);

  // bestsellers come from the API when it is reachable; the built-in
  // trending list is the fallback so the rail is never empty
  bestsellers = signal<Product[]>([]);
  bestsellersLoading = signal(true);
  newArrivals = this.productService.getNewArrivals().slice(0, 8);
  recent = this.recentlyViewed.products().slice(0, 4);

  // shop-by-occasion shortcuts into the right categories
  occasions = [
    { title: 'The Wedding Edit', text: 'Ethnic sets, Nehru jackets & kundan', slug: 'ethnic' },
    { title: 'Festive Gifting', text: 'Pashminas and pieces with a story', slug: 'shawls' },
    { title: 'Work, Done Better', text: 'Oxford shirts, blazers & watches', slug: 'formal' },
    { title: 'Winter in the Valley', text: 'Merino, quilts & woollen layers', slug: 'winter' },
  ];

  // how a handcrafted piece reaches the shelf
  craftSteps = [
    { step: '01', title: 'Sourced in the valley', text: 'Pashmina, wool and silk are bought directly from artisan families across Kashmir.' },
    { step: '02', title: 'Made by hand', text: 'Weaving, embroidery and stone-setting happen on wooden looms and workbenches, not assembly lines.' },
    { step: '03', title: 'Checked & certified', text: 'Every craft product is inspected and certified authentic before it is listed.' },
    { step: '04', title: 'Delivered to you', text: 'Packed with care, shipped across India, Cash on Delivery available.' },
  ];

  // a Kashmiri weaver at his loom — the craft section's photo
  craftImage = 'https://www.luxuriesofkashmir.com/cdn/shop/articles/freepik__traditional-kashmiri-artisan-weaving-a-pashmina-sh__12711.jpg?v=1765172671';
  craftImgFailed = signal(false);

  ngOnInit(): void {
    this.productService.getBestsellers(8).subscribe(res => {
      this.bestsellers.set(res.items);
      this.bestsellersLoading.set(false);
    });
    // refresh new arrivals from the API too, keeping the local list as fallback
    this.productService.listProducts({ sort: 'rating', page: 1, limit: 24 }).subscribe(res => {
      if (res.fromApi) {
        const fresh = res.items.filter(p => p.isNew).slice(0, 8);
        if (fresh.length > 0) this.newArrivals = fresh;
      }
    });
  }
}
