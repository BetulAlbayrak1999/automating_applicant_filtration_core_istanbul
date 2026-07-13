import { eq } from 'drizzle-orm';
import { applicants, schedules } from '@aaf/db';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { newId } from '../lib/crypto';

export const webhookRoutes = new Hono<AppEnv>();

/** Verify Cal.com's HMAC-SHA256 signature over the raw body. */
async function verifyCalcomSignature(
  secret: string,
  rawBody: string,
  signature: string,
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return expected === signature.toLowerCase();
}

/** Cal.com booking webhook -> update the schedule and mark the applicant as scheduled. */
webhookRoutes.post('/calcom', async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header('x-cal-signature-256') ?? '';

  if (c.env.CALCOM_WEBHOOK_SECRET) {
    const ok = await verifyCalcomSignature(c.env.CALCOM_WEBHOOK_SECRET, rawBody, signature);
    if (!ok) return c.json({ error: 'Invalid signature' }, 401);
  }

  const payload = JSON.parse(rawBody) as {
    triggerEvent?: string;
    payload?: {
      uid?: string;
      startTime?: string;
      metadata?: { applicantId?: string };
      responses?: { email?: { value?: string } };
    };
  };

  const booking = payload.payload;
  const applicantId = booking?.metadata?.applicantId;
  if (!applicantId) return c.json({ ok: true, note: 'no applicantId in metadata' });

  const db = c.var.db;
  const meetingTime = booking?.startTime
    ? Math.floor(new Date(booking.startTime).getTime() / 1000)
    : null;
  const cancelled = payload.triggerEvent === 'BOOKING_CANCELLED';

  const existing = await db.query.schedules.findFirst({
    where: eq(schedules.applicantId, applicantId),
  });
  const at = Math.floor(Date.now() / 1000);

  if (existing) {
    await db
      .update(schedules)
      .set({
        meetingTime,
        calcomBookingId: booking?.uid ?? existing.calcomBookingId,
        status: cancelled ? 'cancelled' : 'booked',
        updatedAt: at,
      })
      .where(eq(schedules.id, existing.id));
  } else {
    await db.insert(schedules).values({
      id: newId(),
      applicantId,
      meetingTime,
      calcomBookingId: booking?.uid ?? null,
      status: cancelled ? 'cancelled' : 'booked',
    });
  }

  if (!cancelled) {
    await db
      .update(applicants)
      .set({ status: 'scheduled', updatedAt: at })
      .where(eq(applicants.id, applicantId));
  }

  return c.json({ ok: true });
});
