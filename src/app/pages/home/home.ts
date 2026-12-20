import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatINR, Product } from '../../core/models/product.model';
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

/** One karigar and everything of theirs on the shelf. */
interface Maker {
  name: string;
  craft: string;
  origin: string;
  pieces: number;
  slowestDays: number;
  fromPrice: string;
  initials: string;
  note: string;
}

/** A piece still being made — the "abhi loom par" strip. */
interface OnLoom {
  product: Product;
  dayNow: number;
  percent: number;
}

/** One stop on the Safar route. */
interface SafarStop {
  place: string;
  craft: string;
  pieces: number;
  x: number;
  y: number;
}

// chhoti si haath-likhi note har karigar ke card par —
// dukaan wale board jaisi, badi-badi baatein nahi
const MAKER_NOTES: Record<string, string> = {
  'Ghulam Nabi Dar': 'the 18-day shawl is his',
  'Shabana Bano': 'Lucknow, needle always in hand',
  'Hajira Begum': 'Anantnag weave, made for winter',
  'Mohd. Ashraf': 'sets every kundan stone by hand',
  'Bilal Ahmad Wani': 'leather work, stitched by hand',
  'Farooq Ahmad Bhat': 'aari embroidery that lifts a kurta',
  'Ghulam Rasool': 'the zari-border shawls are his',
  'Zahoor Ahmad': 'weaves checks on a pit loom',
};

@Component({
  selector: 'app-home',
  imports: [RouterLink, Hero, PerksStrip, CategoryGrid, ProductCard, SectionHeading, LookbookBanner, Testimonials, NewsletterCta, Reveal],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private productService = inject(ProductService);
  private recentlyViewed = inject(RecentlyViewedService);

  // Show the built-in catalogue straight away so the home page never
  // sits on a spinner waiting for the API; live data swaps in below.
  bestsellers = signal<Product[]>(this.productService.getTrending().slice(0, 8));
  bestsellersLoading = signal(false);
  newArrivals = this.productService.getNewArrivals().slice(0, 8);
  recent = this.recentlyViewed.products().slice(0, 4);

  // karigar, loom aur safar — pehle local catalogue se (turant
  // dikhe), API aate hi wahi data live se refresh ho jata hai
  makers = signal<Maker[]>(this.buildMakers(this.productService.getProducts()));
  onLoom = signal<OnLoom[]>(this.buildOnLoom(this.productService.getProducts()));
  safar = signal<SafarStop[]>(this.buildSafar(this.productService.getProducts()));

  occasions = [
    { title: 'The Wedding Edit', text: 'Ethnic sets, Nehru jackets & kundan', slug: 'ethnic' },
    { title: 'Festive Gifting', text: 'Pashminas and pieces with a story', slug: 'shawls' },
    { title: 'Workdays, Sorted', text: 'Oxford shirts, blazers & watches', slug: 'formal' },
    { title: 'Winter in the Valley', text: 'Merino, quilts & woollen layers', slug: 'winter' },
  ];

  craftSteps = [
    { step: '01', title: 'Yarn from the valley', text: 'Pashmina, wool and silk are bought from families we know by name, not from a middleman\'s warehouse.' },
    { step: '02', title: 'Made slowly', text: 'A shawl can sit on a wooden loom for eighteen days. We would rather wait than rush the weaver.' },
    { step: '03', title: 'Passport stamped', text: 'Before listing, each piece gets its Craft Passport — maker, technique, place, days of work.' },
    { step: '04', title: 'To Your Door', text: 'Packed with care, delivered across India — free above ₹999, Cash on Delivery if you prefer paying at the door.' },
  ];

  craftImage = 'https://www.luxuriesofkashmir.com/cdn/shop/articles/freepik__traditional-kashmiri-artisan-weaving-a-pashmina-sh__12711.jpg?v=1765172671';
  craftImgFailed = signal(false);

  ngOnInit(): void {
    this.productService.getBestsellers(8).subscribe(res => {
      this.bestsellers.set(res.items);
      this.bestsellersLoading.set(false);
    });
    // karigar asli makers API se; na mile to local wala hi rahega
    this.productService.getMakers(6).subscribe(res => {
      if (!res.fromApi || res.items.length === 0) return;
      this.makers.set(res.items.map(m => ({
        name: m.name,
        craft: m.craft,
        origin: m.origin,
        pieces: m.pieces,
        slowestDays: m.slowestDays,
        fromPrice: m.fromPrice != null ? formatINR(m.fromPrice) : '',
        initials: m.name.split(' ').filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0]).join(''),
        note: m.note || MAKER_NOTES[m.name] || `from ${m.origin}, made by hand`,
      })));
    });
    // poora catalogue ek baar — loom strip, safar aur
    // new arrivals sab isi se bante hain
    this.productService.listProducts({ page: 1, limit: 28 }).subscribe(res => {
      if (!res.fromApi || res.items.length === 0) return;
      this.onLoom.set(this.buildOnLoom(res.items));
      this.safar.set(this.buildSafar(res.items));
      const fresh = res.items.filter(p => p.isNew).slice(0, 8);
      if (fresh.length > 0) this.newArrivals = fresh;
    });
  }

  /** Group the catalogue by karigar, slowest (most haath ka kaam) first. */
  private buildMakers(products: Product[]): Maker[] {
    const byMaker = new Map<string, Product[]>();
    for (const p of products) {
      const name = p.craftPassport?.maker;
      if (!name) continue;
      byMaker.set(name, [...(byMaker.get(name) ?? []), p]);
    }
    return [...byMaker.entries()]
      .map(([name, items]) => {
        const passport = items[0].craftPassport!;
        return {
          name,
          craft: passport.craft,
          origin: passport.origin,
          pieces: items.length,
          slowestDays: Math.max(...items.map(i => i.craftPassport?.makingDays ?? 0)),
          fromPrice: formatINR(Math.min(...items.map(i => i.price))),
          initials: name.split(' ').filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0]).join(''),
          note: MAKER_NOTES[name] ?? `from ${passport.origin}, made by hand`,
        };
      })
      .sort((a, b) => b.slowestDays - a.slowestDays || b.pieces - a.pieces)
      .slice(0, 6);
  }

  /** The four slowest pieces, shown mid-making with a day counter. */
  private buildOnLoom(products: Product[]): OnLoom[] {
    return [...products]
      .filter(p => (p.craftPassport?.makingDays ?? 0) >= 5)
      .sort((a, b) => (b.craftPassport?.makingDays ?? 0) - (a.craftPassport?.makingDays ?? 0))
      .slice(0, 4)
      .map(p => {
        const total = p.craftPassport!.makingDays;
        // din ka hisaab product id se fixed hai, taaki har refresh
        // par number idhar-udhar na bhage
        const dayNow = Math.max(1, Math.min(total - 1, ((Number(p.id) * 7) % total) + 1));
        return { product: p, dayNow, percent: Math.round((dayNow / total) * 100) };
      });
  }

  /** Route stops with piece counts; positions are for the SVG map. */
  private buildSafar(products: Product[]): SafarStop[] {
    const counts = new Map<string, number>();
    for (const p of products) {
      const origin = p.craftPassport?.origin;
      if (origin) counts.set(origin, (counts.get(origin) ?? 0) + 1);
    }
    const stops: Omit<SafarStop, 'pieces'>[] = [
      { place: 'Srinagar', craft: 'Pashmina, aari, kundan', x: 150, y: 62 },
      { place: 'Baramulla', craft: 'Linen and flannel', x: 84, y: 40 },
      { place: 'Budgam', craft: 'Checks on a pit loom', x: 108, y: 108 },
      { place: 'Pulwama', craft: 'Kurtas for children', x: 178, y: 122 },
      { place: 'Anantnag', craft: 'Merino knitwear', x: 232, y: 104 },
      { place: 'Lucknow', craft: 'Chikankari embroidery', x: 420, y: 208 },
    ];
    return stops.map(s => ({ ...s, pieces: counts.get(s.place) ?? 0 }));
  }
}
