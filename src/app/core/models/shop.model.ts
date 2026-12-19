/**
 * Models for the account side of the store: the signed-in user,
 * saved addresses, orders and product reviews.
 * The API payloads are normalised into these shapes in the services.
 */

export interface User {
  id: string | number;
  name: string;
  email: string;
  /** "customer" for shoppers, "admin" for store staff */
  role?: string;
  isAdmin?: boolean;
  phone?: string;
}

export interface Address {
  id?: string | number;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export type OrderStatus =
  | 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productSlug: string;
  productName: string;
  image: string;
  size: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string | number;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  couponCode?: string;
  paymentMethod: string;
  /** pending | paid | failed | cancelled */
  paymentStatus?: string;
  /** Payment session from the server, only on the checkout response. */
  payment?: {
    provider: string; keyId: string; razorpayOrderId: string;
    amount: number; currency: string; method: string;
  };
  address?: Address;
  createdAt?: string;
  /** Who placed it — only sent on the admin orders list. */
  customerName?: string;
  customerEmail?: string;
}

export interface Review {
  id: string | number;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt?: string;
}

/** What a validated coupon is worth, however the API chose to say it. */
export interface AppliedCoupon {
  code: string;
  /** Rupees off, when the API gives a flat amount */
  discountAmount: number;
  /** Percent off, when the API gives a percentage instead */
  discountPercent: number;
  message?: string;
}
