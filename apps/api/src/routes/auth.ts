import { eq } from 'drizzle-orm';
import { admins, sessions } from '@aaf/db';
import { loginSchema } from '@aaf/shared';
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../env';
import { generateToken, keyedHash, verifyPassword } from '../lib/crypto';
import { parseBody } from '../lib/http';
import { requireAuth, SESSION_COOKIE } from '../middleware/auth';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/login', async (c) => {
  const { email, password } = await parseBody(c, loginSchema);
  const db = c.var.db;

  const admin = await db.query.admins.findFirst({ where: eq(admins.email, email) });
  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    throw new HTTPException(401, { message: 'Invalid email or password' });
  }

  const token = generateToken();
  const tokenHash = await keyedHash(token, c.env.SESSION_PEPPER);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;

  await db.insert(sessions).values({ id: tokenHash, adminId: admin.id, expiresAt });
  await db
    .update(admins)
    .set({ lastLoginAt: Math.floor(Date.now() / 1000) })
    .where(eq(admins.id, admin.id));

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'None',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return c.json({ id: admin.id, email: admin.email, name: admin.name, role: admin.role });
});

authRoutes.post('/logout', requireAuth, async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const tokenHash = await keyedHash(token, c.env.SESSION_PEPPER);
    await c.var.db.delete(sessions).where(eq(sessions.id, tokenHash));
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

authRoutes.get('/me', requireAuth, (c) => c.json(c.var.admin));
