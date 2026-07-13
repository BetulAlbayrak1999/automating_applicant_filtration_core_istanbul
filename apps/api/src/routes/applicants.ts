import { and, eq } from 'drizzle-orm';
import {
  applicants,
  auditLog,
  courses,
  formFields,
  interviews,
  messageTemplates,
  priorAcceptances,
} from '@aaf/db';
import { interviewUpdateSchema } from '@aaf/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { newId } from '../lib/crypto';
import { notFound, parseBody } from '../lib/http';
import { requireAuth } from '../middleware/auth';
import { sendEmail } from '../services/email';
import { buildWhatsappLink, renderTemplate } from '../services/templating';

export const applicantRoutes = new Hono<AppEnv>();

applicantRoutes.use('*', requireAuth);

function findAnswer(raw: Record<string, unknown>, fieldKeys: string[]): string {
  for (const key of fieldKeys) {
    if (raw[key] != null && String(raw[key]).trim()) return String(raw[key]);
  }
  return '';
}

/** Record interview notes and/or a decision. */
applicantRoutes.patch('/:id/interview', async (c) => {
  const applicantId = c.req.param('id');
  const input = await parseBody(c, interviewUpdateSchema);
  const db = c.var.db;
  const at = Math.floor(Date.now() / 1000);

  const existing = await db.query.interviews.findFirst({
    where: eq(interviews.applicantId, applicantId),
  });
  if (existing) {
    await db
      .update(interviews)
      .set({
        notes: input.notes ?? existing.notes,
        decision: input.decision ?? existing.decision,
        decidedBy: input.decision ? c.var.admin.id : existing.decidedBy,
        decidedAt: input.decision ? at : existing.decidedAt,
        updatedAt: at,
      })
      .where(eq(interviews.applicantId, applicantId));
  } else {
    await db.insert(interviews).values({
      id: newId(),
      applicantId,
      notes: input.notes ?? null,
      decision: input.decision ?? 'pending',
      decidedBy: input.decision ? c.var.admin.id : null,
      decidedAt: input.decision ? at : null,
    });
  }

  if (input.decision === 'accept' || input.decision === 'reject') {
    await db
      .update(applicants)
      .set({ status: input.decision === 'accept' ? 'accepted' : 'rejected', updatedAt: at })
      .where(eq(applicants.id, applicantId));
  } else if (input.notes) {
    await db
      .update(applicants)
      .set({ status: 'interviewed', updatedAt: at })
      .where(and(eq(applicants.id, applicantId), eq(applicants.status, 'scheduled')));
  }

  return c.json({ ok: true });
});

/**
 * Build ToS-safe WhatsApp deep links for scheduling. The admin opens each link and sends
 * the pre-filled message from their own WhatsApp.
 */
applicantRoutes.get('/course/:courseId/schedule-messages', async (c) => {
  const courseId = c.req.param('courseId');
  const db = c.var.db;

  const course = await db.query.courses.findFirst({ where: eq(courses.id, courseId) });
  if (!course) notFound('Course not found');

  const template = await db.query.messageTemplates.findFirst({
    where: and(
      eq(messageTemplates.courseId, courseId),
      eq(messageTemplates.type, 'schedule'),
      eq(messageTemplates.channel, 'whatsapp'),
    ),
  });
  if (!template) notFound('No schedule/whatsapp template configured for this course');

  const bookingLink = c.req.query('bookingLink') ?? '';
  const list = await db.query.applicants.findMany({
    where: and(eq(applicants.courseId, courseId), eq(applicants.status, 'approved')),
  });

  const messages = list.map((applicant) => {
    const raw = JSON.parse(applicant.fullAnswersJson) as Record<string, unknown>;
    const phone = findAnswer(raw, ['phone', 'whatsapp', 'mobile', 'Phone', 'WhatsApp']);
    const name = applicant.displayName ?? findAnswer(raw, ['name', 'Name', 'full_name']);
    const body = renderTemplate(template.body, {
      name,
      course: course.name,
      booking_link: bookingLink,
    });
    return { applicantId: applicant.id, name, phone, waLink: buildWhatsappLink(phone, body), body };
  });

  return c.json({ messages });
});

/** Final notifications: accepted -> WhatsApp deep links; rejected -> emails via Resend. */
applicantRoutes.post('/course/:courseId/notify', async (c) => {
  const courseId = c.req.param('courseId');
  const db = c.var.db;

  const course = await db.query.courses.findFirst({ where: eq(courses.id, courseId) });
  if (!course) notFound('Course not found');

  const fields = await db.query.formFields.findMany({ where: eq(formFields.courseId, courseId) });
  const emailFieldKeys = fields
    .filter((f) => /e-?mail/i.test(f.label) || /e-?mail/i.test(f.fieldKey))
    .map((f) => f.fieldKey);

  const acceptTpl = await db.query.messageTemplates.findFirst({
    where: and(eq(messageTemplates.courseId, courseId), eq(messageTemplates.type, 'accept')),
  });
  const rejectTpl = await db.query.messageTemplates.findFirst({
    where: and(eq(messageTemplates.courseId, courseId), eq(messageTemplates.type, 'reject')),
  });

  const list = await db.query.applicants.findMany({ where: eq(applicants.courseId, courseId) });
  const acceptedLinks: Array<{ applicantId: string; waLink: string }> = [];
  let emailsSent = 0;

  for (const applicant of list) {
    const raw = JSON.parse(applicant.fullAnswersJson) as Record<string, unknown>;
    const name = applicant.displayName ?? findAnswer(raw, ['name', 'Name']);

    if (applicant.status === 'accepted' && acceptTpl) {
      const phone = findAnswer(raw, ['phone', 'whatsapp', 'mobile']);
      const body = renderTemplate(acceptTpl.body, { name, course: course.name });
      acceptedLinks.push({ applicantId: applicant.id, waLink: buildWhatsappLink(phone, body) });
      await db.insert(priorAcceptances).values({
        id: newId(),
        contactHash: applicant.contactHash,
        courseId,
        courseName: course.name,
      });
    } else if (applicant.status === 'rejected' && rejectTpl) {
      const email = findAnswer(raw, emailFieldKeys);
      if (email) {
        await sendEmail(c.env, {
          to: email,
          subject: rejectTpl.subject ?? `Update on your ${course.name} application`,
          html: renderTemplate(rejectTpl.body, { name, course: course.name }),
        });
        emailsSent += 1;
      }
    }
  }

  await db.insert(auditLog).values({
    id: newId(),
    adminId: c.var.admin.id,
    action: 'applicant.notify',
    entity: 'courses',
    entityId: courseId,
    metadataJson: JSON.stringify({ accepted: acceptedLinks.length, emailsSent }),
  });

  return c.json({ acceptedLinks, emailsSent });
});
