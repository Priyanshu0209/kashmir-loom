import { Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

/**
 * The delivery-address fields, shared by checkout and the account
 * page so both validate exactly the same way. The parent owns the
 * FormGroup (see addressFormGroup below) and the submit button.
 */
@Component({
  selector: 'app-address-form',
  imports: [ReactiveFormsModule],
  templateUrl: './address-form.html',
  styleUrl: './address-form.scss',
})
export class AddressForm {
  form = input.required<FormGroup>();
  /** Unique prefix so label/input ids never clash on a page */
  idPrefix = input('addr');

  showError(control: string): boolean {
    const c = this.form().get(control);
    return !!c && c.invalid && (c.touched || c.dirty);
  }
}
