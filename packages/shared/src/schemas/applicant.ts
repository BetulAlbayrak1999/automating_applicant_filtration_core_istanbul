import { z } from 'zod';
import { APPLICANT_STATUSES, DECISIONS, SCHEDULE_STATUSES } from '../enums';

export const importResultSchema = z.object({
  imported: z.number().int().nonnegative(),
  updated: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
});
export type ImportResult = z.infer<typeof importResultSchema>;

export const applicantSummarySchema = z.object({
  id: z.string(),
  courseId: z.string(),
  displayName: z.string().nullable(),
  status: z.enum(APPLICANT_STATUSES),
  score: z.number().int().min(0).max(100).nullable(),
  explanation: z.string().nullable(),
  priorAcceptedCourse: z.string().nullable(),
  createdAt: z.number(),
});
export type ApplicantSummary = z.infer<typeof applicantSummarySchema>;

export const interviewUpdateSchema = z.object({
  notes: z.string().max(8000).optional(),
  decision: z.enum(DECISIONS).optional(),
});
export type InterviewUpdateInput = z.infer<typeof interviewUpdateSchema>;

export const scheduleSchema = z.object({
  id: z.string(),
  applicantId: z.string(),
  meetingTime: z.number().nullable(),
  calcomBookingId: z.string().nullable(),
  status: z.enum(SCHEDULE_STATUSES),
});
export type Schedule = z.infer<typeof scheduleSchema>;
