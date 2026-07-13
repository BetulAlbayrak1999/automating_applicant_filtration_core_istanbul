# Data model (Cloudflare D1 / SQLite)

D1 is the source of truth. Schema is defined with Drizzle ORM in `packages/db`. IDs are
text UUIDs. Timestamps are Unix epoch seconds (SQLite integer) unless noted.

## Entity overview

```
admins ──< audit_log
courses ──< form_fields
courses ──< applicants ──< scores
                        ├─< schedules
                        ├─< interviews
                        └── (matched via contact_hash) prior_acceptances
courses ──< message_templates
```

## Tables

### admins

Multiple admins can use the system.

| column        | type        | notes                                                       |
| ------------- | ----------- | ----------------------------------------------------------- |
| id            | text PK     | uuid                                                        |
| email         | text unique | login identifier                                            |
| name          | text        |                                                             |
| password_hash | text        | PBKDF2 (WebCrypto), stored as `pbkdf2$iterations$salt$hash` |
| role          | text        | `owner` \| `admin`                                          |
| created_at    | int         |                                                             |
| last_login_at | int null    |                                                             |

### sessions

Server-side sessions (opaque token) for the dashboard.

| column     | type    | notes                         |
| ---------- | ------- | ----------------------------- |
| id         | text PK | random token (hashed at rest) |
| admin_id   | text FK |                               |
| expires_at | int     |                               |
| created_at | int     |                               |

### courses

| column                 | type      | notes                                          |
| ---------------------- | --------- | ---------------------------------------------- |
| id                     | text PK   |                                                |
| name                   | text      |                                                |
| description            | text null |                                                |
| criteria_prompt        | text      | course-specific scoring rubric given to the AI |
| target_candidate_count | int       | desired number of finalists                    |
| ai_provider            | text null | override default provider for this course      |
| google_sheet_id        | text null | source Form sheet / mirror sheet id            |
| status                 | text      | `draft` \| `active` \| `closed`                |
| created_at             | int       |                                                |

### form_fields

Manual per-course configuration of which Google Form fields are PII and which feed the AI.

| column             | type       | notes                                |
| ------------------ | ---------- | ------------------------------------ |
| id                 | text PK    |                                      |
| course_id          | text FK    |                                      |
| field_key          | text       | column key from the Form/Sheet       |
| label              | text       | human label                          |
| is_pii             | int (bool) | if true, value is redacted before AI |
| include_in_scoring | int (bool) | if true, value is sent to AI         |
| position           | int        | display order                        |

### applicants

| column                | type      | notes                                                   |
| --------------------- | --------- | ------------------------------------------------------- |
| id                    | text PK   |                                                         |
| course_id             | text FK   |                                                         |
| external_response_id  | text      | Google Form response id (dedupe key, unique per course) |
| contact_hash          | text      | salted hash of email/phone for cross-course matching    |
| full_answers_json     | text      | raw answers incl. PII — never sent to AI                |
| redacted_answers_json | text      | PII removed; the only thing sent to AI                  |
| display_name          | text null | non-PII label for the UI (e.g. "Applicant #12")         |
| status                | text      | see status lifecycle below                              |
| created_at            | int       |                                                         |
| updated_at            | int       |                                                         |

**Status lifecycle:**
`imported → scored → approved → contacted → scheduled → interviewed → accepted | rejected`

### scores

| column         | type         | notes                         |
| -------------- | ------------ | ----------------------------- |
| id             | text PK      |                               |
| applicant_id   | text FK      |                               |
| score          | int          | 0..100                        |
| explanation    | text         | suited / not suited reasoning |
| model          | text         | provider + model used         |
| prompt_version | text         | for reproducibility           |
| approved_by    | text FK null | admin id                      |
| approved_at    | int null     |                               |
| created_at     | int          |                               |

### prior_acceptances

Lets step 2 show "previously accepted in course X". Populated whenever an applicant is accepted.

| column       | type    | notes                             |
| ------------ | ------- | --------------------------------- |
| id           | text PK |                                   |
| contact_hash | text    | matches `applicants.contact_hash` |
| course_id    | text FK | course they were accepted into    |
| course_name  | text    | denormalized for display          |
| accepted_at  | int     |                                   |

### schedules

| column            | type      | notes                                                 |
| ----------------- | --------- | ----------------------------------------------------- |
| id                | text PK   |                                                       |
| applicant_id      | text FK   |                                                       |
| meeting_time      | int null  | booked slot                                           |
| calcom_booking_id | text null |                                                       |
| status            | text      | `pending` \| `booked` \| `rescheduled` \| `cancelled` |
| created_at        | int       |                                                       |
| updated_at        | int       |                                                       |

### interviews

| column       | type         | notes                             |
| ------------ | ------------ | --------------------------------- |
| id           | text PK      |                                   |
| applicant_id | text FK      |                                   |
| notes        | text null    |                                   |
| decision     | text         | `pending` \| `accept` \| `reject` |
| decided_by   | text FK null | admin id                          |
| decided_at   | int null     |                                   |
| updated_at   | int          |                                   |

### message_templates

Reusable, per-course templates with `{{placeholder}}` interpolation.

| column    | type      | notes                                                      |
| --------- | --------- | ---------------------------------------------------------- |
| id        | text PK   |                                                            |
| course_id | text FK   |                                                            |
| type      | text      | `schedule` \| `accept` \| `reject`                         |
| channel   | text      | `whatsapp` \| `email`                                      |
| subject   | text null | email only                                                 |
| body      | text      | supports `{{name}}`, `{{course}}`, `{{booking_link}}`, ... |

### audit_log

Every mutation for security/traceability.

| column        | type         | notes                                    |
| ------------- | ------------ | ---------------------------------------- |
| id            | text PK      |                                          |
| admin_id      | text FK null | actor                                    |
| action        | text         | e.g. `score.approve`, `applicant.reject` |
| entity        | text         | table name                               |
| entity_id     | text         | affected row                             |
| metadata_json | text null    | before/after or context                  |
| created_at    | int          |                                          |

## Redaction record

`full_answers_json` and `redacted_answers_json` are derived from `form_fields`:

- fields with `is_pii = true` → removed/pseudonymized in the redacted copy;
- fields with `include_in_scoring = true` and `is_pii = false` → included in the redacted copy;
- everything else → stored raw but excluded from the AI payload.

This guarantees the AI only ever sees non-PII, scoring-relevant answers.
