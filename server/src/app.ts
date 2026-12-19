// Express app setup: security headers, CORS, rate limits, routes.
// Kept separate from index.ts so tests can import the app without
// opening a network port.
// Author: Priyanshu Pal

import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { config } from './config';
import { errorHandler, notFoundHandler } from './middleware/error';
import { openApiSpec } from './openapi';
import { authRouter } from './routes/auth';
import { catalogRouter } from './routes/catalog';
import { cartRouter } from './routes/cart';
import { addressRouter, wishlistRouter } from './routes/account';
import { couponRouter, orderRouter } from './routes/orders';
import { miscRouter } from './routes/misc';
import { adminRouter } from './routes/admin';
import { makerRouter } from './routes/makers';
import { paymentRouter } from './routes/payments';
import { prisma } from './db';
import { clearCatalogCache } from './utils/cache';

export const app = express();

// Behind Render/Railway's proxy, req.ip should be the real client IP
// (rate limiting depends on it).
app.set('trust proxy', 1);

app.use(
  helmet({
    // API JSON deta hai, page nahi — CSP yahan matlab ki nahi, baaki
    // headers (nosniff, frameguard, HSTS) helmet khud laga deta hai.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(
  cors({
    // CORS_ORIGIN can be "*" (local dev) or a comma-separated allowlist.
    origin:
      config.corsOrigin === '*'
        ? true
        : config.corsOrigin.split(',').map((origin) => origin.trim()),
  }),
);
// Razorpay webhook ka signature asli raw body par banta hai, isliye
// is ek route ko JSON parser se pehle raw rakho.
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json', limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));

// Small request logger: method, path, status and how long it took.
app.use((req: Request, res: Response, next: NextFunction) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (config.nodeEnv !== 'test') {
      console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - startedAt}ms`);
    }
  });
  next();
});

// Generous limit for browsing, much stricter for login/register so
// password guessing gets throttled quickly. Tests get headroom.
const isTest = config.nodeEnv === 'test';
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 100000 : config.rateLimitGeneral,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again in a few minutes' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 10000 : config.rateLimitAuth,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again in a few minutes' },
});

const api = express.Router();

// Health matlab sirf "process zinda hai" nahi — database jawab de
// raha hai ya nahi, ye bhi batao. DB down ho to 503, taaki uptime
// check aur hum dono ko sach pata chale.
api.get('/health', async (req, res) => {
  const startedAt = Date.now();
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error('db timeout')), 2500)),
    ]);
    res.json({
      status: 'ok',
      service: 'kashmir-loom-server',
      database: 'up',
      dbMs: Date.now() - startedAt,
      time: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      service: 'kashmir-loom-server',
      database: 'down',
      time: new Date().toISOString(),
    });
  }
});
api.get('/openapi.json', (req, res) => {
  res.json(openApiSpec);
});

api.use('/auth', authLimiter, authRouter);
api.use('/', catalogRouter);
api.use('/', makerRouter);
api.use('/payments', paymentRouter);
api.use('/cart', cartRouter);
api.use('/wishlist', wishlistRouter);
api.use('/addresses', addressRouter);
api.use('/coupons', couponRouter);
api.use('/orders', orderRouter);
api.use('/', miscRouter);
api.use('/admin', adminRouter);

// Product/stock changes should show up in the shop straight away.
app.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < 300) clearCatalogCache();
    });
  }
  next();
});

app.use('/api/v1', generalLimiter, api);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use(notFoundHandler);
app.use(errorHandler);
