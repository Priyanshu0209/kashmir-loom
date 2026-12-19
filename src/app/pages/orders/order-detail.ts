import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatINR } from '../../core/models/product.model';
import { Order, OrderStatus } from '../../core/models/shop.model';
import { errorMessage } from '../../core/services/api.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';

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
  private route = inject(ActivatedRoute);

  orderId = this.route.snapshot.paramMap.get('id') ?? '';
  order = signal<Order | null>(null);
  loading = signal(true);
  error = signal('');
  cancelling = signal(false);
  confirmCancel = signal(false);

  steps = STEPS;
  /** How far along the timeline this order is (0-3), -1 if cancelled. */
  progressIndex = computed(() => {
    const status = this.order()?.status;
    return STEPS.findIndex(step => step.status === status);
  });
  canCancel = computed(() => {
    const order = this.order();
    return !!order && this.orderService.canCancel(order);
  });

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

  money(amount: number): string {
    return formatINR(amount);
  }
}
