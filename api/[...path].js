// Vercel serverless entry: the same Express app that runs locally on
// port 4000, served from the shop's own domain under /api/v1.
// The compiled server lives in server/dist (built by vercel.json's
// build command, which also generates the Postgres Prisma client).
// Author: Priyanshu Pal
const { app } = require('../server/dist/src/app');

module.exports = app;
