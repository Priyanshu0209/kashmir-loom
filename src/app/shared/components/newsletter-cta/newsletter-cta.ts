import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-newsletter-cta',
  imports: [FormsModule],
  templateUrl: './newsletter-cta.html',
  styleUrl: './newsletter-cta.scss',
})
export class NewsletterCta {
  email = '';
  done = signal(false);
  error = signal('');

  subscribe(): void {
    const value = this.email.trim();
    // basic check only — there is no backend in this assignment
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.error.set('Please enter a valid email address.');
      return;
    }
    this.error.set('');
    this.done.set(true);
  }
}
