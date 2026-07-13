import type { FormField } from '@aaf/db';

/**
 * Splits raw answers into what is stored (full) and what may be sent to the AI (redacted),
 * based on per-course field configuration. This is the hard PII boundary.
 *
 * Rules:
 *  - `is_pii = true`            -> removed from the redacted copy.
 *  - `include_in_scoring = true` and not PII -> kept in the redacted copy.
 *  - everything else            -> excluded from the AI payload.
 */
export function redactAnswers(
  rawAnswers: Record<string, unknown>,
  fields: FormField[],
): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.isPii || !field.includeInScoring) continue;
    if (field.fieldKey in rawAnswers) {
      redacted[field.label] = rawAnswers[field.fieldKey];
    }
  }
  return redacted;
}

/** Best-effort extraction of an email or phone to build the cross-course contact hash. */
export function extractContact(rawAnswers: Record<string, unknown>, fields: FormField[]): string {
  const emailField = fields.find((f) => /e-?mail/i.test(f.label) || /e-?mail/i.test(f.fieldKey));
  const phoneField = fields.find((f) => /phone|whatsapp|mobile/i.test(f.label));
  const email = emailField ? String(rawAnswers[emailField.fieldKey] ?? '') : '';
  const phone = phoneField ? String(rawAnswers[phoneField.fieldKey] ?? '') : '';
  return (email || phone).trim().toLowerCase();
}
