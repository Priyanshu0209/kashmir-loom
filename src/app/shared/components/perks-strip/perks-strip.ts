import { Component } from '@angular/core';

interface Perk {
  title: string;
  text: string;
  icon: string; // small inline SVG path
}

@Component({
  selector: 'app-perks-strip',
  templateUrl: './perks-strip.html',
  styleUrl: './perks-strip.scss',
})
export class PerksStrip {
  // the four promises a first-time buyer looks for, above the fold
  perks: Perk[] = [
    { title: 'Free Shipping', text: 'On orders above ₹999', icon: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 20a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 7 20Zm10 0a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 17 20Z' },
    { title: 'Easy Returns', text: '7-day exchange policy', icon: 'M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4' },
    { title: 'Pay at Your Door', text: 'Cash on Delivery, no card needed', icon: 'M6 10V8a6 6 0 0 1 12 0v2M5 10h14v10H5zM12 15v2' },
    { title: 'Craft Passport', text: 'Maker, place and days on every piece', icon: 'M12 3l2.5 2 3.4-.3 1 3.3 3 1.7-1.6 3 1.6 3-3 1.7-1 3.3-3.4-.3L12 21l-2.5-2-3.4.3-1-3.3-3-1.7L3.7 11 2.1 8l3-1.7 1-3.3 3.4.3z' },
  ];
}
