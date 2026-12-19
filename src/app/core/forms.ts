import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Address } from './models/shop.model';

/**
 * Shared form building blocks, so login / register / checkout /
 * account all validate names, emails, phones and PIN codes the
 * same way instead of each page inventing its own rules.
 */

export const emailValidators = [Validators.required, Validators.email];
export const passwordValidators = [Validators.required, Validators.minLength(8)];

/** Indian mobile: 10 digits starting 6-9, optional +91 / 0 prefix. */
export const phonePattern = /^(\+91[\s-]?|0)?[6-9]\d{9}$/;

/** Indian PIN code: 6 digits, never starting with 0. */
export const pincodePattern = /^[1-9]\d{5}$/;

export function addressFormGroup(address?: Partial<Address>): FormGroup {
  return new FormGroup({
    fullName: new FormControl(address?.fullName ?? '', [Validators.required, Validators.minLength(2)]),
    phone: new FormControl(address?.phone ?? '', [Validators.required, Validators.pattern(phonePattern)]),
    line1: new FormControl(address?.line1 ?? '', [Validators.required, Validators.minLength(4)]),
    line2: new FormControl(address?.line2 ?? ''),
    city: new FormControl(address?.city ?? '', [Validators.required]),
    state: new FormControl(address?.state ?? '', [Validators.required]),
    pincode: new FormControl(address?.pincode ?? '', [Validators.required, Validators.pattern(pincodePattern)]),
  });
}

/** Read a valid address form back into the Address model. */
export function addressFromForm(form: FormGroup): Address {
  const value = form.getRawValue();
  return {
    fullName: String(value.fullName).trim(),
    phone: String(value.phone).trim(),
    line1: String(value.line1).trim(),
    line2: String(value.line2 ?? '').trim() || undefined,
    city: String(value.city).trim(),
    state: String(value.state).trim(),
    pincode: String(value.pincode).trim(),
  };
}
