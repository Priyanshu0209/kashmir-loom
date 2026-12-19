import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../../core/services/api.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-newsletter-cta',
  imports: [FormsModule],
  templateUrl: './newsletter-cta.html',
  styleUrl: './newsletter-cta.scss',
})
export class NewsletterCta {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  email = '';
  done = signal(false);
  sending = signal(false);
  error = signal('');

  subscribe(): void {
    const value = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.error.set('Please enter a valid email address.');
      return;
    }
    this.sending.set(true);
    this.error.set('');
    this.api.post('/newsletter', { email: value }).subscribe({
      next: () => {
        this.sending.set(false);
        this.done.set(true);
        this.toast.success('You are on the list. See you on Friday.');
      },
      error: err => {
        this.sending.set(false);
        // never pretend a signup worked when it did not
        this.error.set('We could not add you just now. ' + errorMessage(err));
      },
    });
  }
}
