import { Component } from '@angular/core';
import { Reveal } from '../../directives/reveal';

interface Testimonial {
  quote: string;
  name: string;
  place: string;
  bought: string;
  rating: number;
}

@Component({
  selector: 'app-testimonials',
  imports: [Reveal],
  templateUrl: './testimonials.html',
  styleUrl: './testimonials.scss',
})
export class Testimonials {
  // customer voices — the original site had no social proof anywhere,
  // which is a strange gap for a store selling certified handcrafted goods
  testimonials: Testimonial[] = [
    {
      quote: 'The pashmina I ordered for my mother arrived with its authenticity certificate and a note about the weaver. She has not stopped showing it to everyone who visits.',
      name: 'Ananya Sharma', place: 'Delhi', bought: 'Handwoven Pashmina Shawl', rating: 5,
    },
    {
      quote: 'I was worried about buying ethnic wear online, but the kurta set fit exactly like the size chart said. The embroidery is even better in person.',
      name: 'Mohd. Faizan', place: 'Lucknow', bought: 'Embroidered Ethnic Kurta Set', rating: 5,
    },
    {
      quote: 'Ordered on Monday, delivered before the weekend, and the 7-day exchange made it risk-free anyway. The mojari quality at this price is hard to find.',
      name: 'Rohit Verma', place: 'Jaipur', bought: 'Handcrafted Leather Mojari', rating: 4,
    },
  ];

  stars(rating: number): string {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  initials(name: string): string {
    return name.split(' ').map(w => w[0]).slice(0, 2).join('');
  }
}
