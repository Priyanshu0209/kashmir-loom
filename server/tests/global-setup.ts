// Runs once before the test suite: wipe the test database, recreate the
// schema and load the full seed, so tests start from a known catalogue.
// Author: Priyanshu Pal

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

export default function globalSetup(): void {
  const serverRoot = path.resolve(__dirname, '..');
  const testDb = path.join(serverRoot, 'prisma', 'test.db');
  if (fs.existsSync(testDb)) fs.unlinkSync(testDb);

  const env = { ...process.env, DATABASE_URL: 'file:./test.db', NODE_ENV: 'test' };
  execSync('npx prisma db push --skip-generate', { cwd: serverRoot, env, stdio: 'inherit' });
  execSync('npx tsx prisma/seed.ts', { cwd: serverRoot, env, stdio: 'inherit' });
}
