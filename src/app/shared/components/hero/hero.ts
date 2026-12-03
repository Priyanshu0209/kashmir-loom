import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-hero',
  imports: [RouterLink],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  // full-bleed editorial photo (free stock library) — the original site's
  // slider repeated the same text slide, so I replaced it with one strong image
  heroImage = 'https://images.pexels.com/photos/12579900/pexels-photo-12579900.jpeg?auto=compress&cs=tinysrgb&w=1800';
  imgFailed = signal(false);

  // quick numbers shown along the bottom of the hero
  stats = [
    { value: '14+', label: 'Categories' },
    { value: 'Up to 70%', label: 'Off this season' },
    { value: '200+', label: 'Artisan families' },
    { value: '100%', label: 'Certified authentic' },
  ];
}
