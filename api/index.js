// Vercel serverless entry: the same Express app that runs locally on
// port 4000, served from the shop's own domain under /api/v1.
// vercel.json rewrites every /api/* request to this one function and
// Express does its own routing from there. (A [...path] catch-all
// file only matched a single path segment on Vercel, so nested
// routes like /api/v1/health never reached the app.)
// The compiled server lives in server/dist (built by vercel.json's
// build command, which also generates the Postgres Prisma client).
// Author: Priyanshu Pal
const { app } = require('../server/dist/src/app');

module.exports = app;
