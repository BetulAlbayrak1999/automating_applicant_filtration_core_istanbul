import { eq } from 'drizzle-orm';
import { admins, auditLog } from '@aaf/db';
import { createAdminSchema } from '@aaf/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../env';
import { hashPassword, newId } from '../lib/crypto';
import { parseBody } from '../lib/http';
import { requireAuth, requireRole } from '../middleware/auth';

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use('*', requireAuth, requireRole('owner'));

adminRoutes.get('/', async (c) => {
  const rows = await c.var.db.query.admins.findMany();
  return c.json(
    rows.map((a) => ({
      id: a.id,
      email: a.email,
      name: a.name,
      role: a.role,
      createdAt: a.createdAt,
      lastLoginAt: a.lastLoginAt,
    })),
  );
});

adminRoutes.post('/', async (c) => {
  const input = await parseBody(c, createAdminSchema);
  const db = c.var.db;

  const existing = await db.query.admins.findFirst({ where: eq(admins.email, input.email) });
  if (existing) throw new HTTPException(409, { message: 'Email already registered' });

  const id = newId();
  await db.insert(admins).values({
    id,
    email: input.email,
    name: input.name,
    passwordHash: await hashPassword(input.password),
    role: input.role,
  });
  await db.insert(auditLog).values({
    id: newId(),
    adminId: c.var.admin.id,
    action: 'admin.create',
    entity: 'admins',
    entityId: id,
    metadataJson: JSON.stringify({ email: input.email, role: input.role }),
  });

  return c.json({ id, email: input.email, name: input.name, role: input.role }, 201);
});
