// Password hashing with scrypt from Node's own crypto module. It runs on
// the libuv thread pool, so hashing a password never blocks the event
// loop while other shoppers are browsing. (Pure-JS bcrypt blocked the
// whole server for ~180ms per login, which showed up badly under load.)
// Stored format: scrypt$<salt-hex>$<hash-hex>
// Author: Priyanshu Pal

import { randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import bcrypt from 'bcryptjs';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt$${salt}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  // Older seeded hashes were bcrypt; keep accepting them so existing
  // databases do not break.
  if (stored.startsWith('$2')) return bcrypt.compare(password, stored);
  const [scheme, salt, expectedHex] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !expectedHex) return false;
  const actual = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
