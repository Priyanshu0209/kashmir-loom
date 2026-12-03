import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';

interface ContactForm {
  name: string;
  email: string;
  topic: string;
  message: string;
}

@Component({
  selector: 'app-contact',
  imports: [FormsModule, RouterLink, PerksStrip],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  form: ContactForm = { name: '', email: '', topic: 'Order help', message: '' };
  sent = signal(false);
  error = signal('');

  topics = ['Order help', 'Exchange / returns', 'Product question', 'Wholesale & bulk orders', 'Something else'];

  submit(): void {
    // front-end validation only, there is no server in this assignment
    if (!this.form.name.trim() || !this.form.message.trim()) {
      this.error.set('Please fill your name and a short message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email.trim())) {
      this.error.set('Please enter a valid email address so we can reply.');
      return;
    }
    this.error.set('');
    this.sent.set(true);
  }
}
