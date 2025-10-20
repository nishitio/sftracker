import { z } from 'zod';
import { objectId } from './shared';

export const createInfluencerProfileSchema = z.object({
  userId: objectId(),
  displayName: z.string().min(1).max(120),
  bio: z.string().max(2000).optional(),
  avatarUrl: z.string().url().optional(),
  niches: z.array(z.string().min(1)).default([]).optional(),
  socialLinks: z.record(z.string().min(1)).optional(),
  rateCardCents: z.number().int().min(0).optional(),
  availability: z.record(z.any()).optional(),
});

export const updateInfluencerProfileSchema = z.object({
  displayName: z.string().min(1).max(120).optional(),
  bio: z.string().max(2000).optional(),
  avatarUrl: z.string().url().optional(),
  niches: z.array(z.string().min(1)).optional(),
  socialLinks: z.record(z.string().min(1)).optional(),
  rateCardCents: z.number().int().min(0).optional(),
  availability: z.record(z.any()).optional(),
});
