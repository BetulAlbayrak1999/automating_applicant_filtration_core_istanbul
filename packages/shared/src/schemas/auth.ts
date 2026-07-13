import { z } from 'zod';
import { ADMIN_ROLES } from '../enums';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createAdminSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120),
  password: z.string().min(8).max(200),
  role: z.enum(ADMIN_ROLES).default('admin'),
});
export type CreateAdminInput = z.infer<typeof createAdminSchema>;

export const adminPublicSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  role: z.enum(ADMIN_ROLES),
  createdAt: z.number(),
  lastLoginAt: z.number().nullable(),
});
export type AdminPublic = z.infer<typeof adminPublicSchema>;
