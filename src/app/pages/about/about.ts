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
    { title: 'The maker has a name', text: 'Every product carries a Craft Passport — who made it, the technique they used, where they work and how many days it took. Anonymous "handcrafted" labels are not enough for us.' },
    { title: 'Slow is the point', text: 'A pashmina takes eighteen days on a wooden loom. We plan around the weaver\'s pace instead of asking him to hurry, and we say the days out loud on the product page.' },
    { title: 'Honest prices, plain words', text: 'No inflated MRP games beyond a fair discount, no fake countdown timers. If a piece is machine-assisted, the passport says so.' },
  ];

  timeline = [
    { year: 'One shawl', text: 'It began with a single pashmina and a question nobody could answer: who wove this? Kashmir Loom is our attempt to make sure that question always has an answer.' },
    { year: 'The passport', text: 'We started recording the maker, technique, place and making time for every piece, and putting it on the product page where a discount badge usually shouts.' },
    { year: 'Today', text: 'Twenty-eight pieces across fourteen categories, from Srinagar looms to Lucknow embroidery — each one traceable to a pair of hands.' },
  ];
}
