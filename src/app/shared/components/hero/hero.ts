import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-hero',
  imports: [RouterLink],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  // one full-bleed photo instead of a slider — the headline should do
  // the talking, not five rotating banners
  heroImage = 'https://images.pexels.com/photos/12579900/pexels-photo-12579900.jpeg?auto=compress&cs=tinysrgb&w=1800';
  imgFailed = signal(false);

  // quick numbers shown along the bottom of the hero
  stats = [
    { value: '28', label: 'Pieces in the catalogue' },
    { value: 'Every piece', label: 'Carries a Craft Passport' },
    { value: '18 days', label: 'On our slowest pashmina' },
    { value: 'COD', label: 'Pay at your door' },
  ];
}
