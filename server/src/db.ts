// One shared Prisma client for the whole process. Creating a client per
// request would open a new connection pool every time.
// Author: Priyanshu Pal

import { PrismaClient } from '@prisma/client';

// Neon connected through Vercel may arrive as POSTGRES_PRISMA_URL or
// POSTGRES_URL instead of DATABASE_URL — accept any of them.
const databaseUrl =
  process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || '';
// SQLite allows one writer at a time. A single connection makes Prisma
// queue writes neatly instead of several connections fighting over the
// file lock and timing out under load. Postgres keeps its normal pool.
const sqliteUrl =
  databaseUrl.startsWith('file:') && !databaseUrl.includes('connection_limit')
    ? `${databaseUrl}${databaseUrl.includes('?') ? '&' : '?'}connection_limit=1&pool_timeout=30`
    : databaseUrl;

export const prisma = new PrismaClient(
  sqliteUrl ? { datasources: { db: { url: sqliteUrl } } } : undefined,
);

// Local dev runs on SQLite. WAL mode lets shoppers keep browsing while
// an order is being written, instead of every read queueing behind the
// write. Postgres in production does not need this.
if (databaseUrl.startsWith('file:')) {
  prisma
    .$executeRawUnsafe('PRAGMA journal_mode=WAL;')
    .then(() => prisma.$executeRawUnsafe('PRAGMA busy_timeout=5000;'))
    .catch(() => {
      // If the pragmas fail the API still works, just slower under load.
    });
}
