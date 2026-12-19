import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Address, Order, OrderItem, OrderStatus } from '../models/shop.model';
import { ApiService } from './api.service';
import { ProductService } from './product.service';
import { PaymentMethod } from './payment.service';

export interface PlaceOrderRequest {
  address: Address;
  couponCode?: string;
  paymentMethod: PaymentMethod;
}

/**
 * Orders: place, list, track, cancel. Payloads are normalised here
 * so pages only ever see the Order model, whatever field names the
 * API settles on (total vs totalAmount, items vs orderItems, ...).
 */
@Injectable({ providedIn: 'root' })
export class OrderService {
  private api = inject(ApiService);
  private productService = inject(ProductService);

  placeOrder(request: PlaceOrderRequest): Observable<Order> {
    return this.api
      .post<Record<string, unknown>>('/orders', {
        address: request.address,
        couponCode: request.couponCode || undefined,
        paymentMethod: request.paymentMethod,
      })
      .pipe(map(raw => this.normaliseOrder(unwrap(raw))));
  }

  listOrders(): Observable<Order[]> {
    return this.api
      .get<{ items: Record<string, unknown>[] } | Record<string, unknown>[]>('/orders')
      .pipe(map(res => {
        const items = Array.isArray(res) ? res : (res.items ?? []);
        return items.map(raw => this.normaliseOrder(raw));
      }));
  }

  getOrder(id: string): Observable<Order> {
    return this.api
      .get<Record<string, unknown>>(`/orders/${encodeURIComponent(id)}`)
      .pipe(map(raw => this.normaliseOrder(unwrap(raw))));
  }

  /** Admin: every order in the store, newest first, with who placed it. */
  listAllOrders(): Observable<{ orders: Order[]; total: number }> {
    return this.api
      .get<{ items: Record<string, unknown>[]; total: number }>('/admin/orders', { limit: 100 })
      .pipe(map(res => ({
        orders: (res.items ?? []).map(raw => this.normaliseOrder(raw)),
        total: res.total ?? (res.items ?? []).length,
      })));
  }

  /** Admin: headline numbers for the top of the orders page. */
  adminStats(): Observable<{ totalOrders: number; revenue: number; totalUsers: number }> {
    return this.api.get('/admin/stats');
  }

  /** Admin: move an order along (confirmed, shipped, delivered, ...). */
  updateStatus(id: string | number, status: OrderStatus): Observable<Order> {
    return this.api
      .patch<Record<string, unknown>>(`/admin/orders/${encodeURIComponent(String(id))}/status`, { status })
      .pipe(map(raw => this.normaliseOrder(unwrap(raw))));
  }

  cancelOrder(id: string): Observable<Order> {
    return this.api
      .post<Record<string, unknown>>(`/orders/${encodeURIComponent(id)}/cancel`, {})
      .pipe(map(raw => this.normaliseOrder(unwrap(raw))));
  }

  /** Can this order still be cancelled from the tracking page? */
  canCancel(order: Order): boolean {
    return order.status === 'placed' || order.status === 'confirmed';
  }

  private normaliseOrder(raw: Record<string, unknown>): Order {
    const rawItems = (raw['items'] ?? raw['orderItems'] ?? []) as Record<string, unknown>[];
    const items = rawItems.map(item => this.normaliseItem(item));
    const subtotal = Number(
      raw['subtotal'] ?? items.reduce((sum, i) => sum + i.lineTotal, 0),
    );
    const shipping = Number(raw['shipping'] ?? raw['shippingFee'] ?? raw['deliveryFee'] ?? 0);
    const discount = Number(raw['discount'] ?? raw['discountAmount'] ?? 0);
    return {
      id: (raw['id'] ?? raw['orderId'] ?? '') as string | number,
      status: this.normaliseStatus(String(raw['status'] ?? 'placed')),
      items,
      subtotal,
      shipping,
      discount,
      total: Number(raw['total'] ?? raw['totalAmount'] ?? raw['grandTotal'] ?? subtotal + shipping - discount),
      couponCode: raw['couponCode'] ? String(raw['couponCode']) : undefined,
      paymentMethod: String(raw['paymentMethod'] ?? 'COD'),
      paymentStatus: raw['paymentStatus'] ? String(raw['paymentStatus']) : undefined,
      payment: (raw['payment'] as Order['payment']) ?? undefined,
      address: this.normaliseAddress(raw['address'] ?? raw['shippingAddress']),
      customerName: raw['customerName'] ? String(raw['customerName']) : undefined,
      customerEmail: raw['customerEmail'] ? String(raw['customerEmail']) : undefined,
      createdAt: raw['createdAt'] ? String(raw['createdAt']) : undefined,
    };
  }

  private normaliseItem(raw: Record<string, unknown>): OrderItem {
    const slug = String(raw['productSlug'] ?? raw['slug'] ?? '');
    const local = this.productService.getProduct(slug);
    const unitPrice = Number(raw['unitPrice'] ?? raw['price'] ?? local?.price ?? 0);
    const quantity = Number(raw['quantity'] ?? 1);
    return {
      productSlug: slug,
      productName: String(raw['productName'] ?? raw['name'] ?? local?.name ?? slug),
      image: String(raw['image'] ?? local?.image ?? ''),
      size: String(raw['size'] ?? 'One Size'),
      unitPrice,
      quantity,
      lineTotal: Number(raw['lineTotal'] ?? unitPrice * quantity),
    };
  }

  private normaliseAddress(raw: unknown): Address | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const a = raw as Record<string, unknown>;
    return {
      fullName: String(a['fullName'] ?? a['name'] ?? ''),
      phone: String(a['phone'] ?? ''),
      line1: String(a['line1'] ?? a['addressLine1'] ?? ''),
      line2: a['line2'] ? String(a['line2']) : undefined,
      city: String(a['city'] ?? ''),
      state: String(a['state'] ?? ''),
      pincode: String(a['pincode'] ?? a['pinCode'] ?? ''),
    };
  }

  private normaliseStatus(status: string): OrderStatus {
    const s = status.toLowerCase();
    if (s.includes('cancel')) return 'cancelled';
    // "out for delivery" is still in transit — check shipped phrases first
    if (s.includes('ship') || s.includes('transit') || s.includes('dispatch') || s.includes('out for delivery')) return 'shipped';
    if (s.includes('deliver')) return 'delivered';
    if (s.includes('confirm') || s.includes('process') || s.includes('pack')) return 'confirmed';
    return 'placed';
  }
}

function unwrap(raw: Record<string, unknown>): Record<string, unknown> {
  const inner = raw?.['order'];
  return inner && typeof inner === 'object' ? (inner as Record<string, unknown>) : raw;
}
