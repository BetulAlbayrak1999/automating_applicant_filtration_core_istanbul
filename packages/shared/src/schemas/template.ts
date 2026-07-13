import { z } from 'zod';
import { TEMPLATE_CHANNELS, TEMPLATE_TYPES } from '../enums';

export const templateUpsertSchema = z.object({
  type: z.enum(TEMPLATE_TYPES),
  channel: z.enum(TEMPLATE_CHANNELS),
  subject: z.string().max(300).optional(),
  body: z.string().min(1).max(8000),
});
export type TemplateUpsertInput = z.infer<typeof templateUpsertSchema>;

/** Placeholders supported in template bodies. */
export const TEMPLATE_PLACEHOLDERS = [
  'name',
  'course',
  'booking_link',
  'score',
  'meeting_time',
] as const;
export type TemplatePlaceholder = (typeof TEMPLATE_PLACEHOLDERS)[number];
