import type { Bindings } from '../env';

/** Send a transactional email via Resend (used for rejection notifications). */
export async function sendEmail(
  env: Bindings,
  params: { to: string; subject: string; html: string; from?: string },
): Promise<void> {
  if (!env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not configured');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from ?? 'Applications <onboarding@resend.dev>',
      to: params.to,
      subject: params.subject,
      html: params.html,
    }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}
