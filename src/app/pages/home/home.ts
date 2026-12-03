import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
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
export class Home {
  private productService = inject(ProductService);

  // bestsellers run in a sideways rail, new arrivals in the normal grid —
  // the original homepage showed both as identical grids, one after the other
  bestsellers = this.productService.getTrending();
  newArrivals = this.productService.getNewArrivals().slice(0, 8);

  // a Kashmiri weaver at his loom — the craft section's photo
  craftImage = 'https://www.luxuriesofkashmir.com/cdn/shop/articles/freepik__traditional-kashmiri-artisan-weaving-a-pashmina-sh__12711.jpg?v=1765172671';
  craftImgFailed = signal(false);
}
