// Integration tests run against their own SQLite file (prisma/test.db),
// created and seeded in tests/global-setup.ts, so they never touch dev data.
// Author: Priyanshu Pal

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['./tests/global-setup.ts'],
    testTimeout: 30000,
    hookTimeout: 60000,
    // Tests share one database and build on each other's data
    // (register -> cart -> checkout), so run files one at a time.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test.db',
      JWT_SECRET: 'test-secret',
    },
  },
});
