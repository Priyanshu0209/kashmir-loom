import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { emailValidators } from '../../core/forms';
import { errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './auth.scss',
})
export class Login {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  form = new FormGroup({
    email: new FormControl('', emailValidators),
    password: new FormControl('', [Validators.required]),
  });

  showPassword = signal(false);
  submitting = signal(false);
  error = signal('');

  // where to go after signing in — set by the guard, e.g. /checkout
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
    const { email, password } = this.form.getRawValue();
    this.auth.login(String(email).trim(), String(password)).subscribe({
      next: async user => {
        // guest bag + wishlist move into the account, then carry on
        await this.cart.mergeGuestCart();
        await this.wishlist.syncAfterLogin();
        this.submitting.set(false);
        this.toast.success(`Welcome back, ${user.name.split(' ')[0]}.`);
        void this.router.navigateByUrl(this.returnUrl);
      },
      error: err => {
        this.submitting.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
