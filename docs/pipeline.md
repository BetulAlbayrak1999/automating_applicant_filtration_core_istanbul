# Pipeline details

This maps each of the 7 requested steps to concrete endpoints, data changes, and UI.

## 1. Import & redact (PII hidden manually)

**UI:** Course → "Import" → connect the Google Form's linked Sheet → field mapping screen.
On the field mapping screen the admin toggles, per field:

- `is_pii` (hide from AI), and
- `include_in_scoring` (send to AI).

**API:** `POST /api/courses/:id/import`

- Reads rows from the Sheet via the service account.
- Upserts `applicants` keyed by `external_response_id` (idempotent → supports re-import).
- Computes `contact_hash` from email/phone (salted) for cross-course matching.
- Builds `full_answers_json` (raw) and `redacted_answers_json` (from `form_fields` rules).

**Guarantee:** only `redacted_answers_json` is ever passed to the AI.

## 2. AI scoring

**UI:** Course → "Score" button → progress → sortable table (score, explanation, prior
acceptance badge).

**API:** `POST /api/courses/:id/score`

- For each applicant, calls the pluggable `ScoreProvider` with the redacted answers +
  `course.criteria_prompt`.
- Stores `scores.score` (0–100), `scores.explanation`, `model`, `prompt_version`.
- Looks up `prior_acceptances` by `contact_hash` → attaches "accepted before in {course}".
- Marks applicants `scored`. Returns list sorted by score desc.

The rubric (`criteria_prompt`) is course-specific, satisfying "criteria differs course to course".

## 3. Approve → schedule over WhatsApp

**Approve UI:** admin reviews scores and clicks "Approve" (single or bulk). Approving records
`approved_by`/`approved_at` and moves applicants to `approved`.

**Scheduling UI:** "Send scheduling messages" panel lists approved candidates. For each, the
dashboard shows a **WhatsApp deep link**:

```
https://wa.me/<phone>?text=<url-encoded rendered `schedule` template incl. Cal.com link>
```

Clicking opens WhatsApp (desktop/web/mobile) with the message pre-filled; the admin presses
send. This is ToS-safe because the admin sends manually from their own account.

**API:** `GET /api/courses/:id/schedule-messages` returns rendered messages + deep links.
Marking as sent → status `contacted`.

> The optional `tools/whatsapp-bridge/` can auto-send instead, but it is OFF by default and
> carries WhatsApp ToS/ban risk. See its README.

## 4. Live booking tracking

**Booking:** the Cal.com link is embedded in the scheduling message.

**API:** `POST /api/webhooks/calcom`

- Verifies the webhook signature.
- Matches booking → applicant (by email/phone/booking metadata).
- Writes `schedules` (meeting_time, calcom_booking_id), sets applicant status `scheduled`.
- Triggers a Google Sheet mirror update so the "excel" reflects it in runtime.

## 5. Interview notes & decision

**UI:** Course → candidate row → notes field + Accept/Reject control.

**API:** `PATCH /api/applicants/:id/interview`

- Updates `interviews.notes`, `interviews.decision`, `decided_by/at`.
- Status → `interviewed` (and later `accepted`/`rejected` on final decision).
- Mirrors to the Sheet. Human-owned fields (notes) use last-edit-wins on two-way sync.

## 6. Final notifications

**API:** `POST /api/courses/:id/notify`

- **Accepted:** renders the `accept`/`whatsapp` template → returns deep links (admin sends),
  and records a `prior_acceptances` row (so future courses can show it).
- **Rejected:** renders the `reject`/`email` template → sends automatically via Resend.

Accepted → WhatsApp; rejected → email; different content per template. ✔

## 7. Flexible late additions

- `POST /api/courses/:id/import` is idempotent (upsert by `external_response_id`).
- New rows appear as `imported`; the admin can score only the new ones
  (`POST /api/courses/:id/score?only=unscored`).
- Nothing about existing applicants is disturbed.

## Export (CSV / XLSX) at every step

Any stage can be exported to `.csv` or `.xlsx` from the dashboard.

- **API:** `GET /api/courses/:id/export?stage=<stage>&format=json|csv`
  - `stage` ∈ `all | imported | scored | approved | scheduled | interviewed | final`.
  - `format=json` (default) returns `{ columns, rows }` for client-side XLSX generation;
    `format=csv` streams a downloadable CSV directly.
- **UI:** the course page has a stage selector plus **Export CSV** / **Export XLSX** buttons
  (`ExportButtons`). XLSX/CSV are generated in the browser via SheetJS from the returned rows.
- **Columns** are stable across stages (candidate, contact, score, explanation, prior acceptance,
  meeting time, booking status, interview notes, decision, timestamps) so the files line up run to
  run and match the mirrored Google Sheet.

## Google Sheets two-way mirror

- **DB → Sheet:** on any status/score/schedule change, the Worker updates the mirror sheet.
- **Sheet → DB:** a manual "Pull from Sheet" action (and/or a scheduled Cron Trigger) reads
  human-owned columns (notes, decision) back into the DB.
- **Conflict rule:** machine-owned fields (score, status, booking) → DB wins;
  human-owned fields (notes, decision) → most recent edit wins.
