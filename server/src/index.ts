// Server entry point: start listening, shut down cleanly on Ctrl+C /
// platform stop signals so in-flight requests and DB connections close well.
// Author: Priyanshu Pal

import { app } from './app';
import { config } from './config';
import { prisma } from './db';

const server = app.listen(config.port, () => {
  console.log(`Kashmir Loom API listening on http://localhost:${config.port}`);
  console.log(`Swagger UI: http://localhost:${config.port}/api-docs`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
