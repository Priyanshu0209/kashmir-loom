// Central place for environment settings, so the rest of the code never
// reads process.env directly.
// Author: Priyanshu Pal

import { randomBytes } from 'crypto';

// In production a missing JWT_SECRET must never fall back to a known
// string anyone could forge tokens with. Use a random per-instance
// secret instead: browsing works, logins simply will not survive a
// cold start until the real secret is set in the environment.
function jwtSecret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    console.error('JWT_SECRET is not set - using a temporary random secret. Set JWT_SECRET in the environment.');
    return randomBytes(32).toString('hex');
  }
  return 'dev-only-secret-change-in-production';
}

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  jwtSecret: jwtSecret(),
  jwtExpiresIn: '7d',
  // "*" is fine while developing locally. In production set CORS_ORIGIN to
  // the real frontend origin, e.g. https://your-store.example
  corsOrigin: process.env.CORS_ORIGIN || '*',
  // Per-IP request caps (15-minute window). Browsing gets plenty of room
  // because whole offices/hostels can share one public IP; login/register
  // stays tight so password guessing slows down fast.
  rateLimitGeneral: Number(process.env.RATE_LIMIT_GENERAL || 3000),
  rateLimitAuth: Number(process.env.RATE_LIMIT_AUTH || 100),
};

// Business rules in one spot, shared by cart, coupon and checkout code.
export const FREE_SHIPPING_ABOVE = 999;
export const SHIPPING_FEE = 79;

export function shippingFor(subtotalAfterDiscount: number): number {
  return subtotalAfterDiscount >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
}
