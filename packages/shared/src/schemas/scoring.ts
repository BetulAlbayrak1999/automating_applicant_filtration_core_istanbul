import { z } from 'zod';

/** Result returned by any AI ScoreProvider adapter. */
export const scoreResultSchema = z.object({
  score: z.number().int().min(0).max(100),
  explanation: z.string().min(1),
  model: z.string().min(1),
});
export type ScoreResult = z.infer<typeof scoreResultSchema>;

export const scoreRunOptionsSchema = z.object({
  only: z.enum(['all', 'unscored']).default('all'),
});
export type ScoreRunOptions = z.infer<typeof scoreRunOptionsSchema>;

export const approveScoresSchema = z.object({
  applicantIds: z.array(z.string()).min(1),
});
export type ApproveScoresInput = z.infer<typeof approveScoresSchema>;
