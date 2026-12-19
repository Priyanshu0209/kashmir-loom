import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatINR } from '../../core/models/product.model';
import { Order, OrderStatus } from '../../core/models/shop.model';
import { errorMessage } from '../../core/services/api.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { PaymentService } from '../../core/services/payment.service';
import { firstValueFrom } from 'rxjs';

interface TimelineStep {
  status: OrderStatus;
  label: string;
  note: string;
}

const STEPS: TimelineStep[] = [
  { status: 'placed', label: 'Order placed', note: 'We have received your order.' },
  { status: 'confirmed', label: 'Confirmed', note: 'Packed with care by our team.' },
  { status: 'shipped', label: 'Shipped', note: 'On its way to you.' },
  { status: 'delivered', label: 'Delivered', note: 'Enjoy your handcrafted piece.' },
];

@Component({
  selector: 'app-order-detail',
  imports: [DatePipe, RouterLink],
  templateUrl: './order-detail.html',
  styleUrl: './orders.scss',
})
export class OrderDetail implements OnInit {
  private orderService = inject(OrderService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  private payments = inject(PaymentService);
  private route = inject(ActivatedRoute);

  orderId = this.route.snapshot.paramMap.get('id') ?? '';
  /** True straight after checkout, so we can say "order placed" plainly. */
  justPlaced = this.route.snapshot.queryParamMap.get('placed') === '1';
  order = signal<Order | null>(null);
  loading = signal(true);
  error = signal('');
  cancelling = signal(false);
  confirmCancel = signal(false);
  paying = signal(false);

  steps = STEPS;
  /** How far along the timeline this order is (0-3), -1 if cancelled. */
  progressIndex = computed(() => {
    const status = this.order()?.status;
    return STEPS.findIndex(step => step.status === status);
  });
  canCancel = computed(() => {
    const order = this.order();
    return !!order && this.orderService.canCancel(order)
      && !(order.paymentStatus === 'paid' && order.paymentMethod !== 'COD');
  });

  /** Online order still unpaid — offer the pay-now retry. */
  needsPayment = computed(() => {
    const order = this.order();
    return !!order && order.paymentMethod !== 'COD'
      && order.paymentStatus !== 'paid' && order.status !== 'cancelled';
  });

  paymentLabel = computed(() => {
    const order = this.order();
    if (!order) return '';
    if (order.paymentMethod === 'COD') {
      return order.paymentStatus === 'paid' ? 'Cash on Delivery — paid' : 'Cash on Delivery — pay at your door';
    }
    const method = { UPI: 'UPI', CARD: 'Card', NETBANKING: 'NetBanking', WALLET: 'Wallet' }[order.paymentMethod] ?? order.paymentMethod;
    return order.paymentStatus === 'paid' ? `${method} — paid` : `${method} — payment pending`;
  });

  async payNow(): Promise<void> {
    const order = this.order();
    if (!order) return;
    this.paying.set(true);
    try {
      const { payment } = await firstValueFrom(this.payments.retry(order.id));
      const success = await this.payments.openCheckout(payment, {
        name: this.auth.user()?.name,
        email: this.auth.user()?.email,
        phone: order.address?.phone,
      });
      await firstValueFrom(this.payments.verify(success));
      this.toast.success('Payment done. Your order is confirmed.');
      this.load();
    } catch (err) {
      this.toast.info(errorMessage(err));
    } finally {
      this.paying.set(false);
    }
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderService.getOrder(this.orderId).subscribe({
      next: order => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }

  cancel(): void {
    this.cancelling.set(true);
    this.orderService.cancelOrder(this.orderId).subscribe({
      next: order => {
        this.order.set(order);
        this.cancelling.set(false);
        this.confirmCancel.set(false);
        this.toast.info('Your order has been cancelled.');
      },
      error: err => {
        this.cancelling.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  /** Rough delivery date: five days from when the order was placed. */
  deliveryEstimate = computed(() => {
    const created = this.order()?.createdAt;
    if (!created) return '';
    const date = new Date(created);
    date.setDate(date.getDate() + 5);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  });

  money(amount: number): string {
    return formatINR(amount);
  }
}
