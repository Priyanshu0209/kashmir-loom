import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { emailValidators, passwordValidators } from '../../core/forms';
import { errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './auth.scss',
})
export class Register {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  form = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.minLength(2)]),
    email: new FormControl('', emailValidators),
    password: new FormControl('', passwordValidators),
  });

  showPassword = signal(false);
  submitting = signal(false);
  error = signal('');

  returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/account';

  showError(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set('');
    const { name, email, password } = this.form.getRawValue();
    this.auth.register(String(name).trim(), String(email).trim(), String(password)).subscribe({
      next: async user => {
        // anything picked as a guest moves into the new account
        await this.cart.mergeGuestCart();
        await this.wishlist.syncAfterLogin();
        this.submitting.set(false);
        this.toast.success(`Welcome to Kashmir Loom, ${user.name.split(' ')[0]}.`);
        void this.router.navigateByUrl(this.returnUrl);
      },
      error: err => {
        this.submitting.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
