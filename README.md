# Applicant Filtration Automation

A dashboard + API that automates screening applicants for courses. For each course you
import applicants from a Google Form, hide personal information, score candidates with an
AI provider against course-specific criteria, review and approve scores, schedule interviews
over WhatsApp + Cal.com, track bookings and interview notes live, and finally notify accepted
candidates (WhatsApp) and rejected candidates (email).

> **Status:** Scaffolding / Phase 0. See [`docs/roadmap.md`](docs/roadmap.md) for the plan.

---

## The 7-step pipeline

1. **Import & redact** — Pull applicants from the course's Google Form (via its linked Sheet).
   Per course, an admin marks which fields are personal information (PII). A redacted copy is
   generated and **only the redacted copy is ever sent to the AI.**
2. **AI scoring** — Score each applicant `0–100` with an explanation, based on their answers in
   the selected fields and the course-specific criteria. Sort by score. If the applicant was
   accepted in a previous course, that course name is shown.
3. **Approve → schedule** — After an admin approves the scores, the dashboard produces
   pre-filled WhatsApp messages (deep links) containing the scheduling template and a Cal.com
   booking link.
4. **Live booking tracking** — When a candidate books via Cal.com, a webhook updates the
   database in real time; the mirror Google Sheet reflects it.
5. **Interview notes & decision** — Notes and accept/reject decisions are recorded in the
   dashboard (and mirrored to the Sheet).
6. **Final notifications** — Accepted candidates get a WhatsApp message; rejected candidates get
   an email with different content.
7. **Flexible late additions** — Re-importing the Google Form is idempotent; new applicants can
   be added anytime without disturbing existing records.

## Architecture at a glance

| Layer       | Technology                                           | Hosting        |
| ----------- | ---------------------------------------------------- | -------------- |
| Dashboard   | Next.js + TypeScript, Tailwind + shadcn/ui           | Vercel (Hobby) |
| API         | Cloudflare Workers + Hono (TypeScript)               | Cloudflare     |
| Database    | Cloudflare D1 (SQLite) via Drizzle ORM               | Cloudflare     |
| Auth        | Email + password (PBKDF2 via WebCrypto), multi-admin | —              |
| AI          | Pluggable provider (Claude / OpenAI)                 | —              |
| Booking     | Cal.com                                              | —              |
| Sheets sync | Google Sheets API via service account (RS256 JWT)    | —              |
| Email       | Resend                                               | —              |
| WhatsApp    | Deep-link assisted (`wa.me`), ToS-safe               | —              |

See [`docs/architecture.md`](docs/architecture.md) for the full picture.

## Monorepo layout

```
apps/
  web/    Next.js dashboard (Vercel)
  api/    Cloudflare Worker + Hono API
packages/
  db/     Drizzle schema + migrations (D1)
  shared/ Zod schemas & shared DTO types
  config/ Shared tsconfig / eslint / prettier
tools/
  whatsapp-bridge/  OPTIONAL self-hosted auto-send (off by default, ToS risk)
docs/     Architecture, data model, security, setup, roadmap
```

## Documentation

- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Pipeline details](docs/pipeline.md)
- [Security](docs/security.md)
- [Local setup & deployment](docs/setup.md)
- [Roadmap](docs/roadmap.md)

## Quick start (after scaffolding)

```bash
pnpm install
pnpm --filter @aaf/db migrate:local     # apply D1 migrations locally
pnpm --filter @aaf/api dev              # Cloudflare Worker (wrangler)
pnpm --filter @aaf/web dev              # Next.js dashboard
```

See [`docs/setup.md`](docs/setup.md) for environment variables and secrets.
