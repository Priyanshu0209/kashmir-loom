// Error handling: route code throws ApiError for expected problems
// (404, 400, ...) and the central handler turns everything into the
// { error: string } shape the frontend expects.
// Author: Priyanshu Pal

import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Express 4 does not forward rejected promises to the error handler, so
// every async route is wrapped with this instead of try/catch everywhere.
export function asyncHandler(fn: RequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  // Zod validation failures are the client's fault: 400 with the first
  // readable message, e.g. "email: Invalid email".
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const field = first.path.join('.');
    res.status(400).json({ error: field ? `${field}: ${first.message}` : first.message });
    return;
  }

  // Body-parser rejects malformed JSON with a SyntaxError.
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Request body is not valid JSON' });
    return;
  }

  // Anything else is a bug on our side: log it, but do not leak internals.
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
}
