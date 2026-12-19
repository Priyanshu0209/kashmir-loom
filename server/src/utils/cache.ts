// Tiny in-memory cache for catalogue reads. The product list barely
// changes minute to minute, but it is the most-hit part of the API, so
// serving it from memory for a few seconds keeps browsing fast when a
// lot of shoppers arrive together. Anything that changes stock or
// products clears the cache (see app.ts), and checkout always re-reads
// prices and stock from the database, never from here.
// Author: Priyanshu Pal

import { NextFunction, Request, Response } from 'express';

const TTL_MS = 60_000;
// Let Vercel's CDN hold catalogue responses too, not just this process.
// Without s-maxage every visitor's request ran the function and hit the
// database, even for the same product list. A minute of CDN cache plus
// stale-while-revalidate keeps browsing instant; stock and prices are
// still re-checked in the database at checkout, so a briefly stale
// listing can never sell something we do not have.
const CACHE_HEADER = 'public, max-age=30, s-maxage=60, stale-while-revalidate=300';
const entries = new Map<string, { body: unknown; expiresAt: number }>();

export function clearCatalogCache(): void {
  entries.clear();
}

export function catalogCache(req: Request, res: Response, next: NextFunction): void {
  const hit = entries.get(req.originalUrl);
  if (hit && hit.expiresAt > Date.now()) {
    res.set('Cache-Control', CACHE_HEADER);
    res.json(hit.body);
    return;
  }
  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (res.statusCode === 200) {
      entries.set(req.originalUrl, { body, expiresAt: Date.now() + TTL_MS });
      res.set('Cache-Control', CACHE_HEADER);
    }
    return originalJson(body);
  }) as Response['json'];
  next();
}
