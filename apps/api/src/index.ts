import { createDb } from '@aaf/db';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { logger } from 'hono/logger';
import type { AppEnv } from './env';
import { adminRoutes } from './routes/admins';
import { applicantRoutes } from './routes/applicants';
import { authRoutes } from './routes/auth';
import { courseRoutes } from './routes/courses';
import { exportRoutes } from './routes/export';
import { importRoutes } from './routes/import';
import { scoringRoutes } from './routes/scoring';
import { templateRoutes } from './routes/templates';
import { webhookRoutes } from './routes/webhooks';

const app = new Hono<AppEnv>();

app.use('*', logger());

// CORS locked to the dashboard origin; credentials allowed for the session cookie.
app.use('*', (c, next) =>
  cors({
    origin: c.env.DASHBOARD_ORIGIN,
    credentials: true,
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  })(c, next),
);

// Attach a request-scoped Drizzle client.
app.use('*', async (c, next) => {
  c.set('db', createDb(c.env.DB));
  await next();
});

app.get('/', (c) => c.json({ name: 'aaf-api', status: 'ok' }));

app.route('/api/auth', authRoutes);
app.route('/api/admins', adminRoutes);
app.route('/api/courses', courseRoutes);
app.route('/api/courses', importRoutes);
app.route('/api/courses', scoringRoutes);
app.route('/api/courses', exportRoutes);
app.route('/api/applicants', applicantRoutes);
app.route('/api/templates', templateRoutes);
app.route('/api/webhooks', webhookRoutes);

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  console.error(err);
  return c.json({ error: 'Internal server error' }, 500);
});

export default app;
