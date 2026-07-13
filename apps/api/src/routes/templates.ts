import { and, eq } from 'drizzle-orm';
import { messageTemplates } from '@aaf/db';
import { templateUpsertSchema } from '@aaf/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { newId } from '../lib/crypto';
import { parseBody } from '../lib/http';
import { requireAuth } from '../middleware/auth';

export const templateRoutes = new Hono<AppEnv>();

templateRoutes.use('*', requireAuth);

templateRoutes.get('/course/:courseId', async (c) => {
  const rows = await c.var.db.query.messageTemplates.findMany({
    where: eq(messageTemplates.courseId, c.req.param('courseId')),
  });
  return c.json(rows);
});

/** Create or replace a template for a (course, type, channel) tuple. */
templateRoutes.put('/course/:courseId', async (c) => {
  const courseId = c.req.param('courseId');
  const input = await parseBody(c, templateUpsertSchema);
  const db = c.var.db;

  const existing = await db.query.messageTemplates.findFirst({
    where: and(
      eq(messageTemplates.courseId, courseId),
      eq(messageTemplates.type, input.type),
      eq(messageTemplates.channel, input.channel),
    ),
  });

  if (existing) {
    await db
      .update(messageTemplates)
      .set({ subject: input.subject ?? null, body: input.body })
      .where(eq(messageTemplates.id, existing.id));
    return c.json({ id: existing.id });
  }

  const id = newId();
  await db.insert(messageTemplates).values({
    id,
    courseId,
    type: input.type,
    channel: input.channel,
    subject: input.subject ?? null,
    body: input.body,
  });
  return c.json({ id }, 201);
});
