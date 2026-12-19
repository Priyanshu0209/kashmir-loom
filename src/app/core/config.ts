/**
 * Central place for the few values that change between environments.
 *
 * API_BASE_URL points at the local backend while developing.
 * For production, change this one line to the hosted API URL
 * (for example "https://api.example.com/api/v1") and rebuild.
 * Until a backend is hosted, catalogue browsing falls back to the
 * built-in product list, so the public site keeps working.
 */
export const API_BASE_URL = 'http://localhost:4000/api/v1';

/** Orders at or above this subtotal (INR) ship free. */
export const FREE_SHIPPING_ABOVE = 999;

/** Delivery charge (INR) for orders below the free-shipping mark. */
export const SHIPPING_FEE = 79;
