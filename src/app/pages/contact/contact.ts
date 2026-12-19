import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { emailValidators } from '../../core/forms';
import { ApiService, errorMessage } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink, PerksStrip],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  form = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.minLength(2)]),
    email: new FormControl('', emailValidators),
    topic: new FormControl('Order help', [Validators.required]),
    message: new FormControl('', [Validators.required, Validators.minLength(10)]),
  });

  topics = ['Order help', 'Exchange / returns', 'Product question', 'Wholesale & bulk orders', 'Something else'];

  sending = signal(false);
  sent = signal(false);
  error = signal('');
  sentName = signal('');

  showError(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.sending.set(true);
    this.error.set('');
    this.api.post('/contact', {
      name: String(value.name).trim(),
      email: String(value.email).trim(),
      subject: String(value.topic),
      message: String(value.message).trim(),
    }).subscribe({
      next: () => {
        this.sending.set(false);
        this.sentName.set(String(value.name).trim().split(' ')[0]);
        this.sent.set(true);
        this.toast.success('Message sent. We reply within 1–2 working days.');
      },
      error: err => {
        this.sending.set(false);
        // honest failure: keep the typed message, never fake a send
        this.error.set(
          'Your message could not be sent just now. ' + errorMessage(err) +
          ' Your text is still here — please try again in a little while.',
        );
      },
    });
  }

  writeAnother(): void {
    this.form.reset({ topic: 'Order help' });
    this.sent.set(false);
    this.error.set('');
  }
}
