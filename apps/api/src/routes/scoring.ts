import { and, desc, eq, inArray } from 'drizzle-orm';
import { applicants, auditLog, courses, priorAcceptances, scores } from '@aaf/db';
import { approveScoresSchema, scoreRunOptionsSchema } from '@aaf/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { newId } from '../lib/crypto';
import { notFound, parseBody } from '../lib/http';
import { requireAuth } from '../middleware/auth';
import { getScoreProvider, PROMPT_VERSION } from '../services/ai';

export const scoringRoutes = new Hono<AppEnv>();

scoringRoutes.use('*', requireAuth);

/** Run AI scoring for a course's applicants. */
scoringRoutes.post('/:id/score', async (c) => {
  const courseId = c.req.param('id');
  const only = scoreRunOptionsSchema.parse({ only: c.req.query('only') ?? 'all' }).only;
  const db = c.var.db;

  const course = await db.query.courses.findFirst({ where: eq(courses.id, courseId) });
  if (!course) notFound('Course not found');

  const provider = getScoreProvider(c.env, course.aiProvider);
  const list = await db.query.applicants.findMany({ where: eq(applicants.courseId, courseId) });
  const targets = only === 'unscored' ? list.filter((a) => a.status === 'imported') : list;

  let scored = 0;
  const failures: string[] = [];
  for (const applicant of targets) {
    try {
      const answers = JSON.parse(applicant.redactedAnswersJson) as Record<string, unknown>;
      const result = await provider.score(
        { answers },
        { courseName: course.name, criteriaPrompt: course.criteriaPrompt },
      );
      await db.insert(scores).values({
        id: newId(),
        applicantId: applicant.id,
        score: result.score,
        explanation: result.explanation,
        model: result.model,
        promptVersion: PROMPT_VERSION,
      });
      await db
        .update(applicants)
        .set({ status: 'scored', updatedAt: Math.floor(Date.now() / 1000) })
        .where(eq(applicants.id, applicant.id));
      scored += 1;
    } catch (err) {
      failures.push(`${applicant.id}: ${(err as Error).message}`);
    }
  }

  return c.json({ scored, failed: failures.length, failures });
});

/** Sorted review list with score, explanation, and prior-acceptance badge. */
scoringRoutes.get('/:id/results', async (c) => {
  const courseId = c.req.param('id');
  const db = c.var.db;

  const list = await db.query.applicants.findMany({ where: eq(applicants.courseId, courseId) });
  const results = [];
  for (const applicant of list) {
    const latest = await db.query.scores.findFirst({
      where: eq(scores.applicantId, applicant.id),
      orderBy: desc(scores.createdAt),
    });
    const prior = await db.query.priorAcceptances.findFirst({
      where: eq(priorAcceptances.contactHash, applicant.contactHash),
    });
    results.push({
      id: applicant.id,
      displayName: applicant.displayName,
      status: applicant.status,
      score: latest?.score ?? null,
      explanation: latest?.explanation ?? null,
      approvedAt: latest?.approvedAt ?? null,
      priorAcceptedCourse: prior?.courseName ?? null,
      createdAt: applicant.createdAt,
    });
  }
  results.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return c.json(results);
});

/** Approve scores for the given applicants (moves them to `approved`). */
scoringRoutes.post('/:id/approve', async (c) => {
  const { applicantIds } = await parseBody(c, approveScoresSchema);
  const db = c.var.db;
  const at = Math.floor(Date.now() / 1000);

  for (const applicantId of applicantIds) {
    const latest = await db.query.scores.findFirst({
      where: eq(scores.applicantId, applicantId),
      orderBy: desc(scores.createdAt),
    });
    if (latest) {
      await db
        .update(scores)
        .set({ approvedBy: c.var.admin.id, approvedAt: at })
        .where(eq(scores.id, latest.id));
    }
  }
  await db
    .update(applicants)
    .set({ status: 'approved', updatedAt: at })
    .where(and(inArray(applicants.id, applicantIds), eq(applicants.courseId, c.req.param('id'))));

  await db.insert(auditLog).values({
    id: newId(),
    adminId: c.var.admin.id,
    action: 'score.approve',
    entity: 'applicants',
    entityId: c.req.param('id'),
    metadataJson: JSON.stringify({ count: applicantIds.length }),
  });

  return c.json({ approved: applicantIds.length });
});
