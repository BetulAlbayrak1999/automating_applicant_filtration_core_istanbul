-- Initial schema for the applicant filtration system.

CREATE TABLE `admins` (
  `id` text PRIMARY KEY NOT NULL,
  `email` text NOT NULL,
  `name` text NOT NULL,
  `password_hash` text NOT NULL,
  `role` text DEFAULT 'admin' NOT NULL,
  `created_at` integer NOT NULL,
  `last_login_at` integer
);
CREATE UNIQUE INDEX `admins_email_unique` ON `admins` (`email`);

CREATE TABLE `sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `admin_id` text NOT NULL,
  `expires_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE INDEX `sessions_admin_idx` ON `sessions` (`admin_id`);

CREATE TABLE `courses` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `description` text,
  `criteria_prompt` text NOT NULL,
  `target_candidate_count` integer DEFAULT 0 NOT NULL,
  `ai_provider` text,
  `google_sheet_id` text,
  `status` text DEFAULT 'draft' NOT NULL,
  `created_at` integer NOT NULL
);

CREATE TABLE `form_fields` (
  `id` text PRIMARY KEY NOT NULL,
  `course_id` text NOT NULL,
  `field_key` text NOT NULL,
  `label` text NOT NULL,
  `is_pii` integer DEFAULT false NOT NULL,
  `include_in_scoring` integer DEFAULT true NOT NULL,
  `position` integer DEFAULT 0 NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE UNIQUE INDEX `form_fields_course_key_idx` ON `form_fields` (`course_id`,`field_key`);

CREATE TABLE `applicants` (
  `id` text PRIMARY KEY NOT NULL,
  `course_id` text NOT NULL,
  `external_response_id` text NOT NULL,
  `contact_hash` text NOT NULL,
  `full_answers_json` text NOT NULL,
  `redacted_answers_json` text NOT NULL,
  `display_name` text,
  `status` text DEFAULT 'imported' NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE UNIQUE INDEX `applicants_course_response_idx` ON `applicants` (`course_id`,`external_response_id`);
CREATE INDEX `applicants_contact_idx` ON `applicants` (`contact_hash`);
CREATE INDEX `applicants_course_status_idx` ON `applicants` (`course_id`,`status`);

CREATE TABLE `scores` (
  `id` text PRIMARY KEY NOT NULL,
  `applicant_id` text NOT NULL,
  `score` integer NOT NULL,
  `explanation` text NOT NULL,
  `model` text NOT NULL,
  `prompt_version` text NOT NULL,
  `approved_by` text,
  `approved_at` integer,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`applicant_id`) REFERENCES `applicants`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`approved_by`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE no action
);
CREATE INDEX `scores_applicant_idx` ON `scores` (`applicant_id`);

CREATE TABLE `prior_acceptances` (
  `id` text PRIMARY KEY NOT NULL,
  `contact_hash` text NOT NULL,
  `course_id` text NOT NULL,
  `course_name` text NOT NULL,
  `accepted_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE INDEX `prior_acceptances_contact_idx` ON `prior_acceptances` (`contact_hash`);

CREATE TABLE `schedules` (
  `id` text PRIMARY KEY NOT NULL,
  `applicant_id` text NOT NULL,
  `meeting_time` integer,
  `calcom_booking_id` text,
  `status` text DEFAULT 'pending' NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`applicant_id`) REFERENCES `applicants`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE INDEX `schedules_applicant_idx` ON `schedules` (`applicant_id`);

CREATE TABLE `interviews` (
  `id` text PRIMARY KEY NOT NULL,
  `applicant_id` text NOT NULL,
  `notes` text,
  `decision` text DEFAULT 'pending' NOT NULL,
  `decided_by` text,
  `decided_at` integer,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`applicant_id`) REFERENCES `applicants`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`decided_by`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE no action
);
CREATE UNIQUE INDEX `interviews_applicant_idx` ON `interviews` (`applicant_id`);

CREATE TABLE `message_templates` (
  `id` text PRIMARY KEY NOT NULL,
  `course_id` text NOT NULL,
  `type` text NOT NULL,
  `channel` text NOT NULL,
  `subject` text,
  `body` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE UNIQUE INDEX `templates_course_type_idx` ON `message_templates` (`course_id`,`type`,`channel`);

CREATE TABLE `audit_log` (
  `id` text PRIMARY KEY NOT NULL,
  `admin_id` text,
  `action` text NOT NULL,
  `entity` text NOT NULL,
  `entity_id` text NOT NULL,
  `metadata_json` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE no action
);
CREATE INDEX `audit_entity_idx` ON `audit_log` (`entity`,`entity_id`);
