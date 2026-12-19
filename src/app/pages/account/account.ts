import { Component, inject, OnInit, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { addressFormGroup, addressFromForm } from '../../core/forms';
import { Address } from '../../core/models/shop.model';
import { AddressService } from '../../core/services/address.service';
import { errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { AddressForm } from '../../shared/components/address-form/address-form';

@Component({
  selector: 'app-account',
  imports: [RouterLink, AddressForm],
  templateUrl: './account.html',
  styleUrl: './account.scss',
})
export class Account implements OnInit {
  auth = inject(AuthService);
  cart = inject(CartService);
  wishlist = inject(WishlistService);
  private addresses = inject(AddressService);
  private orders = inject(OrderService);
  private toast = inject(ToastService);
  private router = inject(Router);

  profileLoading = signal(true);
  orderCount = signal<number | null>(null);
  profileError = signal('');

  addressList = signal<Address[]>([]);
  addressesLoading = signal(true);
  addressesError = signal('');

  // the add/edit form: editingId null = adding a new address
  formOpen = signal(false);
  editingId = signal<string | number | null>(null);
  form: FormGroup = addressFormGroup();
  saving = signal(false);
  formError = signal('');
  deletingId = signal<string | number | null>(null);

  ngOnInit(): void {
    this.auth.refreshMe().subscribe({
      next: () => this.profileLoading.set(false),
      error: err => {
        this.profileLoading.set(false);
        // saved profile still shows; only note that it may be stale
        this.profileError.set(errorMessage(err));
      },
    });
    this.loadAddresses();
    this.orders.listOrders().subscribe({
      next: list => this.orderCount.set(list.length),
      error: () => this.orderCount.set(null),
    });
  }

  loadAddresses(): void {
    this.addressesLoading.set(true);
    this.addressesError.set('');
    this.addresses.list().subscribe({
      next: list => {
        this.addressList.set(list);
        this.addressesLoading.set(false);
      },
      error: err => {
        this.addressesLoading.set(false);
        this.addressesError.set(errorMessage(err));
      },
    });
  }

  startAdd(): void {
    this.editingId.set(null);
    this.form = addressFormGroup({ fullName: this.auth.user()?.name ?? '' });
    this.formError.set('');
    this.formOpen.set(true);
  }

  startEdit(address: Address): void {
    this.editingId.set(address.id ?? null);
    this.form = addressFormGroup(address);
    this.formError.set('');
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  saveAddress(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    const address = addressFromForm(this.form);
    const id = this.editingId();
    const request = id != null ? this.addresses.update(id, address) : this.addresses.create(address);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.toast.success(id != null ? 'Address updated.' : 'Address saved.');
        this.loadAddresses();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      },
    });
  }

  deleteAddress(address: Address): void {
    if (address.id == null) return;
    this.deletingId.set(address.id);
    this.addresses.remove(address.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.toast.info('Address deleted.');
        this.loadAddresses();
      },
      error: err => {
        this.deletingId.set(null);
        this.toast.error(errorMessage(err));
      },
    });
  }

  logout(): void {
    this.auth.logout();
    this.cart.onLogout();
    this.wishlist.onLogout();
    this.toast.info('You have been signed out. See you soon.');
    void this.router.navigate(['/']);
  }
}
