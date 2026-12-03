import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';
import { NewsletterCta } from '../../shared/components/newsletter-cta/newsletter-cta';

@Component({
  selector: 'app-about',
  imports: [RouterLink, PerksStrip, NewsletterCta],
  templateUrl: './about.html',
  styleUrl: './about.scss',
})
export class About {
  // wide banner photo under the page head — a silk saree from the collection
  bannerImage = 'https://thesaffronhouse.com/cdn/shop/files/IMG_8088.jpg?v=1729253617&width=1400';
  bannerFailed = signal(false);

  values = [
    { title: 'Handcrafted, honestly', text: 'Our shawls, jewellery and ethnic pieces are made by hand in Kashmir. No factory copies, and every craft product is certified authentic before it is listed.' },
    { title: 'Fair to the maker', text: 'We buy directly from artisan families, so more of what you pay reaches the person who actually made the product.' },
    { title: 'Done better, not faster', text: 'Fast fashion is easy to copy. We would rather take one extra week and ship something that lasts years — that is what "Everything. Done Better." means to us.' },
  ];

  timeline = [
    { year: 'The beginning', text: '15-11 started with a simple idea — bring genuine Kashmiri craft and honest everyday clothing to shoppers across India, without the middlemen.' },
    { year: 'Growing the family', text: 'We partnered with more artisan families across the valley and expanded into menswear, womenswear, kids, footwear and watches.' },
    { year: 'Today', text: 'Fourteen categories, new arrivals every Friday, and member pricing for our regulars — with the same promise we started with.' },
  ];
}
