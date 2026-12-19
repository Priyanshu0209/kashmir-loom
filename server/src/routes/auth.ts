// Registration, login and password reset.
// Author: Priyanshu Pal

import { Router } from 'express';
import { hashPassword, verifyPassword } from '../utils/password';
import crypto from 'crypto';
import { z } from 'zod';
import { config } from '../config';
import { prisma } from '../db';
import { requireAuth, signToken } from '../middleware/auth';
import { ApiError, asyncHandler } from '../middleware/error';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

function publicUser(user: { id: number; name: string; email: string; role: string }) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password } = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ApiError(409, 'An account with this email already exists');

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({ data: { name, email, passwordHash } });

    res.status(201).json({ token: signToken(publicUser(user)), user: publicUser(user) });
  }),
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    // Same message for unknown email and wrong password, so the endpoint
    // cannot be used to check which emails have accounts.
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new ApiError(401, 'Invalid email or password');
    }

    res.json({ token: signToken(publicUser(user)), user: publicUser(user) });
  }),
);

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// JWTs are stateless, so there is nothing to delete server-side; the client
// discards its token. The endpoint exists so the frontend flow is explicit.
authRouter.post('/logout', requireAuth, (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

authRouter.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const { email } = forgotSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    let resetToken: string | undefined;
    if (user) {
      resetToken = crypto.randomBytes(32).toString('hex');
      await prisma.user.update({
        where: { id: user.id },
        data: {
          // Store only the hash: a database leak must not hand out
          // working password-reset links.
          resetTokenHash: crypto.createHash('sha256').update(resetToken).digest('hex'),
          resetTokenExpiry: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        },
      });
      // TODO: email the reset link once an email provider is configured.
    }

    // Always the same message, whether or not the email has an account.
    const body: Record<string, string> = {
      message: 'If an account exists for this email, a password reset link has been sent',
    };
    // Dev-only stub so the flow can be tested without email. Never in prod.
    if (resetToken && !config.isProduction) body.resetToken = resetToken;
    res.json(body);
  }),
);

const resetSchema = z.object({
  token: z.string().min(10, 'Reset token is missing'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

authRouter.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const { token, newPassword } = resetSchema.parse(req.body);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findFirst({
      where: { resetTokenHash: tokenHash, resetTokenExpiry: { gt: new Date() } },
    });
    if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(newPassword),
        resetTokenHash: null,
        resetTokenExpiry: null,
      },
    });
    res.json({ message: 'Password updated, please log in with your new password' });
  }),
);
