// Central place for environment settings, so the rest of the code never
// reads process.env directly.
// Author: Priyanshu Pal

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  // A fallback keeps local dev painless; production must set a real secret.
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-in-production',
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
