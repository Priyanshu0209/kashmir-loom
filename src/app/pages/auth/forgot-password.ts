import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { emailValidators } from '../../core/forms';
import { ApiError, errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './auth.scss',
})
export class ForgotPassword {
  private auth = inject(AuthService);

  form = new FormGroup({ email: new FormControl('', emailValidators) });
  submitting = signal(false);
  sent = signal(false);
  error = signal('');

  showError(): boolean {
    const c = this.form.get('email');
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set('');
    this.auth.forgotPassword(String(this.form.getRawValue().email).trim()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.sent.set(true);
      },
      error: err => {
        this.submitting.set(false);
        // An unreachable service is worth saying plainly; anything else
        // gets the same neutral confirmation, so this form can never be
        // used to check whether an email is registered with us.
        if (err instanceof ApiError && err.offline) {
          this.error.set(errorMessage(err));
        } else {
          this.sent.set(true);
        }
      },
    });
  }
}
