import { z } from 'zod';
import { AI_PROVIDERS, COURSE_STATUSES } from '../enums';

export const courseCreateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  criteriaPrompt: z.string().min(1).max(8000),
  targetCandidateCount: z.number().int().positive().max(10000),
  aiProvider: z.enum(AI_PROVIDERS).optional(),
  googleSheetId: z.string().max(200).optional(),
});
export type CourseCreateInput = z.infer<typeof courseCreateSchema>;

export const courseUpdateSchema = courseCreateSchema.partial().extend({
  status: z.enum(COURSE_STATUSES).optional(),
});
export type CourseUpdateInput = z.infer<typeof courseUpdateSchema>;

export const formFieldConfigSchema = z.object({
  fieldKey: z.string().min(1),
  label: z.string().min(1),
  isPii: z.boolean(),
  includeInScoring: z.boolean(),
  position: z.number().int().nonnegative(),
});
export type FormFieldConfig = z.infer<typeof formFieldConfigSchema>;

export const fieldMappingSchema = z.object({
  fields: z.array(formFieldConfigSchema).min(1),
});
export type FieldMappingInput = z.infer<typeof fieldMappingSchema>;
