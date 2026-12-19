import { Component, inject, OnInit, signal } from '@angular/core';
import { FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { addressFormGroup, addressFromForm } from '../../core/forms';
import { formatINR } from '../../core/models/product.model';
import { Address } from '../../core/models/shop.model';
import { AddressService } from '../../core/services/address.service';
import { ApiError, errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { PaymentMethod, PaymentService } from '../../core/services/payment.service';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../core/services/toast.service';
import { AddressForm } from '../../shared/components/address-form/address-form';

/**
 * Checkout: delivery address + payment (UPI/card/netbanking/wallet
 * Razorpay se, ya Cash on Delivery) + order summary.
 * The order is placed against the server cart, so before submitting
 * we make sure the bag is synced; if the store service cannot be
 * reached we say so plainly and keep everything the shopper typed.
 */
@Component({
  selector: 'app-checkout',
  imports: [FormsModule, ReactiveFormsModule, RouterLink, AddressForm],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout implements OnInit {
  cart = inject(CartService);
  auth = inject(AuthService);
  private addresses = inject(AddressService);
  private orders = inject(OrderService);
  private payments = inject(PaymentService);
  private toast = inject(ToastService);
  private router = inject(Router);

  form: FormGroup = addressFormGroup({ fullName: this.auth.user()?.name ?? '' });
  savedAddresses = signal<Address[]>([]);
  selectedAddressId = signal<string>('new');
  saveAddress = signal(true);

  // payment options asli dukaan jaise; online Razorpay se chalega,
  // keys setup na hon to server mana kar dega aur hum sach bata denge
  paymentOptions: { value: PaymentMethod; title: string; hint: string }[] = [
    { value: 'UPI', title: 'UPI', hint: 'GPay, PhonePe, Paytm — pay instantly from any UPI app' },
    { value: 'CARD', title: 'Debit / Credit Card', hint: 'Visa, Mastercard, RuPay — in Razorpay\'s secure window' },
    { value: 'NETBANKING', title: 'NetBanking', hint: 'Pay straight from your bank' },
    { value: 'WALLET', title: 'Wallet', hint: 'Paytm, Mobikwik and other wallets' },
    { value: 'COD', title: 'Cash on Delivery', hint: 'Pay when the order reaches your door. Cash or UPI, either works.' },
  ];
  paymentMethod = signal<PaymentMethod>('COD');
  onlineEnabled = signal<boolean | null>(null);

  couponCode = signal('');
  applyingCoupon = signal(false);
  placing = signal(false);
  error = signal('');

  async ngOnInit(): Promise<void> {
    if (this.cart.items().length === 0) {
      // a refresh lands here before the server bag loads — check first
      await this.cart.loadServerCart();
      if (this.cart.items().length === 0 && !this.cart.syncError()) {
        void this.router.navigate(['/cart']);
        return;
      }
    }
    // online payment chalu hai ya abhi setup ho raha hai — server batayega
    this.payments.config().subscribe({
      next: cfg => this.onlineEnabled.set(cfg.onlineEnabled),
      error: () => this.onlineEnabled.set(false),
    });
    // offer saved addresses as one-tap choices, newest form stays editable
    this.addresses.list().subscribe({
      next: list => {
        this.savedAddresses.set(list);
        const preferred = list.find(a => a.isDefault) ?? list[0];
        if (preferred) this.useSavedAddress(preferred);
      },
      error: () => {
        // no saved addresses (or service down) — the blank form still works
      },
    });
  }

  money(amount: number): string {
    return formatINR(amount);
  }

  useSavedAddress(address: Address): void {
    this.selectedAddressId.set(String(address.id ?? 'new'));
    this.form = addressFormGroup(address);
  }

  useNewAddress(): void {
    this.selectedAddressId.set('new');
    this.form = addressFormGroup({ fullName: this.auth.user()?.name ?? '' });
  }

  async applyCoupon(): Promise<void> {
    const code = this.couponCode().trim();
    if (!code) return;
    this.applyingCoupon.set(true);
    const ok = await this.cart.validateCoupon(code);
    this.applyingCoupon.set(false);
    if (ok) this.couponCode.set('');
  }

  async placeOrder(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please complete the delivery address — the highlighted fields need attention.');
      return;
    }
    if (this.cart.items().length === 0) {
      void this.router.navigate(['/cart']);
      return;
    }
    if (this.paymentMethod() !== 'COD' && this.onlineEnabled() === false) {
      this.error.set('Online payment is still being set up, so it cannot take this order yet. Choose Cash on Delivery — pay at your door, nothing in advance.');
      return;
    }
    this.placing.set(true);
    this.error.set('');

    // the server places the order from the server cart, so make sure
    // any guest items were merged before we ask it to check out
    if (this.cart.syncError() || this.cart.items().some(item => item.serverId == null)) {
      await this.cart.mergeGuestCart();
      if (this.cart.syncError()) {
        this.placing.set(false);
        this.error.set(
          'We could not reach the store service to confirm your bag, so the order was not placed. ' +
          'Your address is saved on this page — please try again in a little while.',
        );
        return;
      }
    }

    const address = addressFromForm(this.form);
    this.orders.placeOrder({
      address,
      couponCode: this.cart.coupon()?.code,
      paymentMethod: this.paymentMethod(),
    }).subscribe({
      next: order => {
        // keep the address for next time, but never block the order on it
        if (this.saveAddress() && this.selectedAddressId() === 'new') {
          this.addresses.create(address).subscribe({ error: () => undefined });
        }
        this.cart.clear();
        void this.cart.loadServerCart();
        if (order.payment) {
          void this.payOnline(order.id, order.payment, address.phone);
          return;
        }
        this.placing.set(false);
        this.toast.success('Order placed. Pay in cash when it arrives.');
        void this.router.navigate(['/orders', order.id], { queryParams: { placed: 1 } });
      },
      error: err => {
        this.placing.set(false);
        this.error.set(
          err instanceof ApiError && err.offline
            ? 'We could not reach the store service, so your order was not placed and nothing was charged. Please try again in a little while.'
            : errorMessage(err),
        );
      },
    });
  }

  /** Razorpay window kholo, phir signature server se verify karwao. */
  private async payOnline(
    orderId: string | number,
    session: NonNullable<import('../../core/models/shop.model').Order['payment']>,
    phone: string,
  ): Promise<void> {
    try {
      const success = await this.payments.openCheckout(session, {
        name: this.auth.user()?.name,
        email: this.auth.user()?.email,
        phone,
      });
      await firstValueFrom(this.payments.verify(success));
      this.toast.success('Payment done. Your order is confirmed.');
    } catch (err) {
      // window band / fail — order save hai, wahi se retry hoga
      this.toast.info(errorMessage(err));
    } finally {
      this.placing.set(false);
      void this.router.navigate(['/orders', orderId], { queryParams: { placed: 1 } });
    }
  }
}
