import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const now = () => Math.floor(Date.now() / 1000);

export const admins = sqliteTable('admins', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['owner', 'admin'] })
    .notNull()
    .default('admin'),
  createdAt: integer('created_at').notNull().$defaultFn(now),
  lastLoginAt: integer('last_login_at'),
});

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(), // hashed opaque token
    adminId: text('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at').notNull(),
    createdAt: integer('created_at').notNull().$defaultFn(now),
  },
  (t) => ({ byAdmin: index('sessions_admin_idx').on(t.adminId) }),
);

export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  criteriaPrompt: text('criteria_prompt').notNull(),
  targetCandidateCount: integer('target_candidate_count').notNull().default(0),
  aiProvider: text('ai_provider', { enum: ['claude', 'openai'] }),
  googleSheetId: text('google_sheet_id'),
  status: text('status', { enum: ['draft', 'active', 'closed'] })
    .notNull()
    .default('draft'),
  createdAt: integer('created_at').notNull().$defaultFn(now),
});

export const formFields = sqliteTable(
  'form_fields',
  {
    id: text('id').primaryKey(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    fieldKey: text('field_key').notNull(),
    label: text('label').notNull(),
    isPii: integer('is_pii', { mode: 'boolean' }).notNull().default(false),
    includeInScoring: integer('include_in_scoring', { mode: 'boolean' }).notNull().default(true),
    position: integer('position').notNull().default(0),
  },
  (t) => ({
    byCourseKey: uniqueIndex('form_fields_course_key_idx').on(t.courseId, t.fieldKey),
  }),
);

export const applicants = sqliteTable(
  'applicants',
  {
    id: text('id').primaryKey(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    externalResponseId: text('external_response_id').notNull(),
    contactHash: text('contact_hash').notNull(),
    fullAnswersJson: text('full_answers_json').notNull(),
    redactedAnswersJson: text('redacted_answers_json').notNull(),
    displayName: text('display_name'),
    status: text('status', {
      enum: [
        'imported',
        'scored',
        'approved',
        'contacted',
        'scheduled',
        'interviewed',
        'accepted',
        'rejected',
      ],
    })
      .notNull()
      .default('imported'),
    createdAt: integer('created_at').notNull().$defaultFn(now),
    updatedAt: integer('updated_at').notNull().$defaultFn(now),
  },
  (t) => ({
    byCourseResponse: uniqueIndex('applicants_course_response_idx').on(
      t.courseId,
      t.externalResponseId,
    ),
    byContact: index('applicants_contact_idx').on(t.contactHash),
    byCourseStatus: index('applicants_course_status_idx').on(t.courseId, t.status),
  }),
);

export const scores = sqliteTable(
  'scores',
  {
    id: text('id').primaryKey(),
    applicantId: text('applicant_id')
      .notNull()
      .references(() => applicants.id, { onDelete: 'cascade' }),
    score: integer('score').notNull(),
    explanation: text('explanation').notNull(),
    model: text('model').notNull(),
    promptVersion: text('prompt_version').notNull(),
    approvedBy: text('approved_by').references(() => admins.id),
    approvedAt: integer('approved_at'),
    createdAt: integer('created_at').notNull().$defaultFn(now),
  },
  (t) => ({ byApplicant: index('scores_applicant_idx').on(t.applicantId) }),
);

export const priorAcceptances = sqliteTable(
  'prior_acceptances',
  {
    id: text('id').primaryKey(),
    contactHash: text('contact_hash').notNull(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    courseName: text('course_name').notNull(),
    acceptedAt: integer('accepted_at').notNull().$defaultFn(now),
  },
  (t) => ({ byContact: index('prior_acceptances_contact_idx').on(t.contactHash) }),
);

export const schedules = sqliteTable(
  'schedules',
  {
    id: text('id').primaryKey(),
    applicantId: text('applicant_id')
      .notNull()
      .references(() => applicants.id, { onDelete: 'cascade' }),
    meetingTime: integer('meeting_time'),
    calcomBookingId: text('calcom_booking_id'),
    status: text('status', {
      enum: ['pending', 'booked', 'rescheduled', 'cancelled'],
    })
      .notNull()
      .default('pending'),
    createdAt: integer('created_at').notNull().$defaultFn(now),
    updatedAt: integer('updated_at').notNull().$defaultFn(now),
  },
  (t) => ({ byApplicant: index('schedules_applicant_idx').on(t.applicantId) }),
);

export const interviews = sqliteTable(
  'interviews',
  {
    id: text('id').primaryKey(),
    applicantId: text('applicant_id')
      .notNull()
      .references(() => applicants.id, { onDelete: 'cascade' }),
    notes: text('notes'),
    decision: text('decision', { enum: ['pending', 'accept', 'reject'] })
      .notNull()
      .default('pending'),
    decidedBy: text('decided_by').references(() => admins.id),
    decidedAt: integer('decided_at'),
    updatedAt: integer('updated_at').notNull().$defaultFn(now),
  },
  (t) => ({ byApplicant: uniqueIndex('interviews_applicant_idx').on(t.applicantId) }),
);

export const messageTemplates = sqliteTable(
  'message_templates',
  {
    id: text('id').primaryKey(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    type: text('type', { enum: ['schedule', 'accept', 'reject'] }).notNull(),
    channel: text('channel', { enum: ['whatsapp', 'email'] }).notNull(),
    subject: text('subject'),
    body: text('body').notNull(),
  },
  (t) => ({
    byCourseType: uniqueIndex('templates_course_type_idx').on(t.courseId, t.type, t.channel),
  }),
);

export const auditLog = sqliteTable(
  'audit_log',
  {
    id: text('id').primaryKey(),
    adminId: text('admin_id').references(() => admins.id),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id').notNull(),
    metadataJson: text('metadata_json'),
    createdAt: integer('created_at').notNull().$defaultFn(now),
  },
  (t) => ({ byEntity: index('audit_entity_idx').on(t.entity, t.entityId) }),
);

export type Admin = typeof admins.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type FormField = typeof formFields.$inferSelect;
export type Applicant = typeof applicants.$inferSelect;
export type Score = typeof scores.$inferSelect;
export type Schedule = typeof schedules.$inferSelect;
export type Interview = typeof interviews.$inferSelect;
export type MessageTemplate = typeof messageTemplates.$inferSelect;
