import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { passwordValidators } from '../../core/forms';
import { errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

/** Landing page for the reset link emailed by /auth/forgot-password. */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: './auth.scss',
})
export class ResetPassword {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // the reset token travels in the emailed link: /reset-password?token=...
  token = this.route.snapshot.queryParamMap.get('token') ?? '';

  form = new FormGroup(
    {
      password: new FormControl('', passwordValidators),
      confirm: new FormControl('', [Validators.required]),
    },
    {
      validators: group =>
        group.get('password')?.value === group.get('confirm')?.value
          ? null
          : { mismatch: true },
    },
  );

  showPassword = signal(false);
  submitting = signal(false);
  error = signal('');

  showError(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  showMismatch(): boolean {
    const c = this.form.get('confirm');
    return this.form.hasError('mismatch') && !!c && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set('');
    this.auth.resetPassword(this.token, String(this.form.getRawValue().password)).subscribe({
      next: () => {
        this.submitting.set(false);
        this.toast.success('Password updated. Please sign in with your new password.');
        void this.router.navigate(['/login']);
      },
      error: err => {
        this.submitting.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
