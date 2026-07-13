export const ADMIN_ROLES = ['owner', 'admin'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const COURSE_STATUSES = ['draft', 'active', 'closed'] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export const APPLICANT_STATUSES = [
  'imported',
  'scored',
  'approved',
  'contacted',
  'scheduled',
  'interviewed',
  'accepted',
  'rejected',
] as const;
export type ApplicantStatus = (typeof APPLICANT_STATUSES)[number];

export const SCHEDULE_STATUSES = ['pending', 'booked', 'rescheduled', 'cancelled'] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export const DECISIONS = ['pending', 'accept', 'reject'] as const;
export type Decision = (typeof DECISIONS)[number];

export const TEMPLATE_TYPES = ['schedule', 'accept', 'reject'] as const;
export type TemplateType = (typeof TEMPLATE_TYPES)[number];

export const TEMPLATE_CHANNELS = ['whatsapp', 'email'] as const;
export type TemplateChannel = (typeof TEMPLATE_CHANNELS)[number];

export const AI_PROVIDERS = ['claude', 'openai'] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];
