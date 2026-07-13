import { eq } from 'drizzle-orm';
import { courses, formFields } from '@aaf/db';
import { courseCreateSchema, courseUpdateSchema, fieldMappingSchema } from '@aaf/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { newId } from '../lib/crypto';
import { notFound, parseBody } from '../lib/http';
import { requireAuth } from '../middleware/auth';

export const courseRoutes = new Hono<AppEnv>();

courseRoutes.use('*', requireAuth);

courseRoutes.get('/', async (c) => {
  const rows = await c.var.db.query.courses.findMany();
  return c.json(rows);
});

courseRoutes.post('/', async (c) => {
  const input = await parseBody(c, courseCreateSchema);
  const id = newId();
  await c.var.db.insert(courses).values({
    id,
    name: input.name,
    description: input.description,
    criteriaPrompt: input.criteriaPrompt,
    targetCandidateCount: input.targetCandidateCount,
    aiProvider: input.aiProvider,
    googleSheetId: input.googleSheetId,
  });
  return c.json({ id }, 201);
});

courseRoutes.get('/:id', async (c) => {
  const course = await c.var.db.query.courses.findFirst({
    where: eq(courses.id, c.req.param('id')),
  });
  if (!course) notFound('Course not found');
  const fields = await c.var.db.query.formFields.findMany({
    where: eq(formFields.courseId, course.id),
  });
  return c.json({ ...course, fields });
});

courseRoutes.patch('/:id', async (c) => {
  const input = await parseBody(c, courseUpdateSchema);
  await c.var.db
    .update(courses)
    .set(input)
    .where(eq(courses.id, c.req.param('id')));
  return c.json({ ok: true });
});

/** Save the per-course field mapping (which fields are PII / included in scoring). */
courseRoutes.put('/:id/fields', async (c) => {
  const courseId = c.req.param('id');
  const { fields } = await parseBody(c, fieldMappingSchema);
  const db = c.var.db;

  await db.delete(formFields).where(eq(formFields.courseId, courseId));
  await db.insert(formFields).values(
    fields.map((f) => ({
      id: newId(),
      courseId,
      fieldKey: f.fieldKey,
      label: f.label,
      isPii: f.isPii,
      includeInScoring: f.includeInScoring,
      position: f.position,
    })),
  );
  return c.json({ ok: true, count: fields.length });
});
