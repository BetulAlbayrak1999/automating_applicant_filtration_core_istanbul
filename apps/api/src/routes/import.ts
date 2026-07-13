import { and, eq } from 'drizzle-orm';
import { applicants, courses, formFields } from '@aaf/db';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { keyedHash, newId } from '../lib/crypto';
import { notFound, parseBody } from '../lib/http';
import { requireAuth } from '../middleware/auth';
import { extractContact, redactAnswers } from '../services/redaction';
import { readSheet } from '../services/sheets';

export const importRoutes = new Hono<AppEnv>();

importRoutes.use('*', requireAuth);

const importSchema = z.object({
  spreadsheetId: z.string().min(1).optional(),
  range: z.string().min(1).default('A1:ZZ'),
  responseIdColumn: z.string().default('Timestamp'),
});

/**
 * Idempotent import from the course's Google Form sheet. Upserts by external response id so
 * re-imports and late additions never disturb existing applicants (pipeline step 7).
 */
importRoutes.post('/:id/import', async (c) => {
  const courseId = c.req.param('id');
  const input = await parseBody(c, importSchema);
  const db = c.var.db;

  const course = await db.query.courses.findFirst({ where: eq(courses.id, courseId) });
  if (!course) notFound('Course not found');

  const spreadsheetId = input.spreadsheetId ?? course.googleSheetId;
  if (!spreadsheetId) notFound('No spreadsheet configured for this course');

  const fields = await db.query.formFields.findMany({ where: eq(formFields.courseId, courseId) });
  const rows = await readSheet(c.env, spreadsheetId, input.range);
  if (rows.length < 2) return c.json({ imported: 0, updated: 0, skipped: 0 });

  const header = rows[0]!;
  const idIdx = header.indexOf(input.responseIdColumn);

  let imported = 0;
  let updated = 0;
  let skipped = 0;

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]!;
    const raw: Record<string, unknown> = {};
    header.forEach((key, i) => (raw[key] = row[i] ?? ''));

    const externalResponseId = idIdx >= 0 ? String(row[idIdx] ?? `row-${r}`) : `row-${r}`;
    if (!externalResponseId.trim()) {
      skipped += 1;
      continue;
    }

    const contact = extractContact(raw, fields);
    const contactHash = await keyedHash(contact || externalResponseId, c.env.CONTACT_HASH_SALT);
    const redacted = redactAnswers(raw, fields);
    const at = Math.floor(Date.now() / 1000);

    const existing = await db.query.applicants.findFirst({
      where: and(
        eq(applicants.courseId, courseId),
        eq(applicants.externalResponseId, externalResponseId),
      ),
    });

    if (existing) {
      await db
        .update(applicants)
        .set({
          fullAnswersJson: JSON.stringify(raw),
          redactedAnswersJson: JSON.stringify(redacted),
          contactHash,
          updatedAt: at,
        })
        .where(eq(applicants.id, existing.id));
      updated += 1;
    } else {
      await db.insert(applicants).values({
        id: newId(),
        courseId,
        externalResponseId,
        contactHash,
        fullAnswersJson: JSON.stringify(raw),
        redactedAnswersJson: JSON.stringify(redacted),
        displayName: `Applicant #${r}`,
        status: 'imported',
      });
      imported += 1;
    }
  }

  return c.json({ imported, updated, skipped });
});
