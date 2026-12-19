import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatINR } from '../../core/models/product.model';
import { Order, OrderStatus } from '../../core/models/shop.model';
import { errorMessage } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Store admin: every order that has come in, who placed it, and a
 * status dropdown to move each one along. The server checks the
 * admin role again on every call, so this page alone grants nothing.
 */
@Component({
  selector: 'app-admin-orders',
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-orders.html',
  styleUrl: './admin-orders.scss',
})
export class AdminOrders implements OnInit {
  auth = inject(AuthService);
  private orderService = inject(OrderService);
  private toast = inject(ToastService);

  orders = signal<Order[]>([]);
  total = signal(0);
  revenue = signal<number | null>(null);
  totalUsers = signal<number | null>(null);
  loading = signal(true);
  error = signal('');
  updatingId = signal<string | number | null>(null);
  filter = signal<'all' | OrderStatus>('all');

  statuses: OrderStatus[] = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderService.listAllOrders().subscribe({
      next: ({ orders, total }) => {
        this.orders.set(orders);
        this.total.set(total);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(errorMessage(err));
      },
    });
    this.orderService.adminStats().subscribe({
      next: stats => {
        this.revenue.set(stats.revenue);
        this.totalUsers.set(stats.totalUsers);
      },
      error: () => undefined,
    });
  }

  visibleOrders(): Order[] {
    const f = this.filter();
    return f === 'all' ? this.orders() : this.orders().filter(o => o.status === f);
  }

  countFor(status: OrderStatus): number {
    return this.orders().filter(o => o.status === status).length;
  }

  changeStatus(order: Order, event: Event): void {
    const status = (event.target as HTMLSelectElement).value as OrderStatus;
    if (status === order.status) return;
    this.updatingId.set(order.id);
    this.orderService.updateStatus(order.id, status).subscribe({
      next: updated => {
        this.orders.update(list => list.map(o => (o.id === updated.id ? { ...o, ...updated } : o)));
        this.updatingId.set(null);
        this.toast.success(`Order #${order.id} is now ${status}.`);
      },
      error: err => {
        this.updatingId.set(null);
        this.toast.error(errorMessage(err));
        this.load();
      },
    });
  }

  money(amount: number): string {
    return formatINR(amount);
  }

  itemCount(order: Order): number {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }
}
