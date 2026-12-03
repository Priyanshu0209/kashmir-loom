import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-section-heading',
  imports: [RouterLink],
  templateUrl: './section-heading.html',
  styleUrl: './section-heading.scss',
})
export class SectionHeading {
  eyebrow = input('');
  title = input.required<string>();
  linkText = input('');
  linkRoute = input('/shop');
}
