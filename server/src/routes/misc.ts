// Newsletter signup and the contact form. Both are public (no login) and
// simply save to the database for now.
// Author: Priyanshu Pal

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { asyncHandler } from '../middleware/error';

export const miscRouter = Router();

const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

miscRouter.post(
  '/newsletter',
  asyncHandler(async (req, res) => {
    const { email } = newsletterSchema.parse(req.body);

    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing) {
      // Friendly, not an error: they are already on the list.
      res.json({ message: 'You are already subscribed — thank you!' });
      return;
    }
    await prisma.newsletterSubscriber.create({ data: { email } });
    res.status(201).json({ message: 'You are on the Friday letter list. See you with fresh pieces off the loom.' });
  }),
);

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  subject: z.string().trim().max(150).optional().default(''),
  message: z.string().trim().min(5, 'Please write a slightly longer message').max(5000),
});

miscRouter.post(
  '/contact',
  asyncHandler(async (req, res) => {
    const data = contactSchema.parse(req.body);
    await prisma.contactMessage.create({ data });
    res.status(201).json({ message: 'Thanks for writing to us — we will reply within 2 working days.' });
  }),
);
