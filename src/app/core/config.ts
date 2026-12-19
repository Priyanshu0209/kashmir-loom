/**
 * Central place for the few values that change between environments.
 *
 * Locally the API runs on its own port; in production the same
 * Express app is served from this site's own domain under /api/v1
 * (Vercel serverless), so no separate API host is needed. If the API
 * is ever unreachable, catalogue browsing falls back to the built-in
 * product list and the shop keeps working.
 */
const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
export const API_BASE_URL = isLocalhost ? 'http://localhost:4000/api/v1' : '/api/v1';

/** Orders at or above this subtotal (INR) ship free. */
export const FREE_SHIPPING_ABOVE = 999;

/** Delivery charge (INR) for orders below the free-shipping mark. */
export const SHIPPING_FEE = 79;
