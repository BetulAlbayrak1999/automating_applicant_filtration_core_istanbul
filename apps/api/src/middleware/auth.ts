import { eq } from 'drizzle-orm';
import { admins, sessions } from '@aaf/db';
import type { AdminRole } from '@aaf/shared';
import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../env';
import { keyedHash } from '../lib/crypto';

export const SESSION_COOKIE = 'aaf_session';

/** Requires a valid session cookie; loads the admin into `c.var.admin`. */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw new HTTPException(401, { message: 'Not authenticated' });

  const db = c.var.db;
  const tokenHash = await keyedHash(token, c.env.SESSION_PEPPER);
  const session = await db.query.sessions.findFirst({ where: eq(sessions.id, tokenHash) });

  if (!session || session.expiresAt < Math.floor(Date.now() / 1000)) {
    throw new HTTPException(401, { message: 'Session expired' });
  }

  const admin = await db.query.admins.findFirst({ where: eq(admins.id, session.adminId) });
  if (!admin) throw new HTTPException(401, { message: 'Account not found' });

  c.set('admin', {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt,
  });
  await next();
});

/** Requires the authenticated admin to have one of the given roles. */
export function requireRole(...roles: AdminRole[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (!roles.includes(c.var.admin.role)) {
      throw new HTTPException(403, { message: 'Insufficient role' });
    }
    await next();
  });
}
