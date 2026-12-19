// Authentication middleware. The frontend sends the JWT as
// "Authorization: Bearer <token>"; we verify it and reload the user from
// the database so role changes / deleted accounts take effect immediately.
// Author: Priyanshu Pal

import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { prisma } from '../db';
import { ApiError } from './error';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

// Attach the logged-in user to the request object for route handlers.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
    if (!token) throw new ApiError(401, 'Please log in to continue');

    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    } catch {
      throw new ApiError(401, 'Your session has expired, please log in again');
    }

    const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
    if (!user) throw new ApiError(401, 'Account no longer exists');

    req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

// Use after requireAuth on admin-only routes.
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    next(new ApiError(403, 'Admin access required'));
    return;
  }
  next();
}
