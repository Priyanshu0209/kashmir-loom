import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export type PaymentMethod = 'COD' | 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';

/** Server jo payment shuru karne ke liye deta hai. Amount paise me. */
export interface PaymentSession {
  provider: string;
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  method: string;
}

export interface PaymentConfig {
  onlineEnabled: boolean;
  provider: string;
  keyId: string | null;
  methods: string[];
}

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

/**
 * Razorpay Checkout kholna aur signature server se verify karwana.
 * Paise wala faisla hamesha server karta hai — browser sirf window
 * kholta hai aur Razorpay ka jawab wapas bhejta hai.
 */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private api = inject(ApiService);
  private scriptLoading: Promise<boolean> | null = null;

  config(): Observable<PaymentConfig> {
    return this.api.get<PaymentConfig>('/payments/config');
  }

  verify(success: RazorpaySuccess): Observable<{ verified: boolean }> {
    return this.api.post<{ verified: boolean }>('/payments/verify', success, 15000);
  }

  retry(orderId: string | number): Observable<{ payment: PaymentSession }> {
    return this.api.post<{ payment: PaymentSession }>(
      `/payments/orders/${encodeURIComponent(String(orderId))}/retry`, {}, 15000,
    );
  }

  /**
   * Razorpay ki window kholo. Resolve hota hai success jawab ke saath,
   * reject hota hai agar customer window band kar de ya payment fail ho.
   */
  async openCheckout(
    session: PaymentSession,
    customer: { name?: string; email?: string; phone?: string },
  ): Promise<RazorpaySuccess> {
    const loaded = await this.loadScript();
    if (!loaded || !window.Razorpay) {
      throw new Error('Payment window khul nahi payi. Internet check karke dobara try karo.');
    }
    return new Promise<RazorpaySuccess>((resolve, reject) => {
      const checkout = new window.Razorpay!({
        key: session.keyId,
        amount: session.amount,
        currency: session.currency,
        name: 'Kashmir Loom',
        description: 'Karigar ki dukaan se order',
        order_id: session.razorpayOrderId,
        prefill: {
          name: customer.name ?? '',
          email: customer.email ?? '',
          contact: customer.phone ?? '',
        },
        theme: { color: '#9a3b26' },
        handler: (response: RazorpaySuccess) => resolve(response),
        modal: {
          ondismiss: () => reject(new Error('Payment window band ho gayi. Order save hai, order page se dobara payment kar sakte ho.')),
        },
      });
      checkout.open();
    });
  }

  private loadScript(): Promise<boolean> {
    if (window.Razorpay) return Promise.resolve(true);
    if (this.scriptLoading) return this.scriptLoading;
    this.scriptLoading = new Promise<boolean>(resolve => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
    return this.scriptLoading;
  }
}
