# Roadmap

Phased delivery. Each phase is independently useful and reviewable.

## Phase 0 — Foundations (scaffold)

- [x] Architecture & docs
- [ ] pnpm monorepo, shared tsconfig/eslint/prettier
- [ ] `packages/db`: Drizzle schema + first migration + seed
- [ ] `packages/shared`: Zod DTOs + shared types
- [ ] `apps/api`: Hono Worker skeleton, D1 binding, auth (email+password, sessions), audit log
- [ ] `apps/web`: Next.js + Tailwind + shadcn, branded design system, login, app shell
- [ ] CI: lint + typecheck + build

## Phase 1 — Import & redaction

- [ ] Google Sheets service-account client (RS256 JWT via WebCrypto)
- [ ] Course CRUD + field mapping (is_pii / include_in_scoring)
- [ ] Idempotent import (upsert by external_response_id) + redaction engine
- [ ] Redaction preview in the dashboard

## Phase 2 — AI scoring

- [ ] Pluggable `ScoreProvider` (Claude + OpenAI adapters)
- [ ] Course criteria_prompt editor
- [ ] Scoring run + sortable review table + prior-acceptance badges
- [ ] Approve (single/bulk)

## Phase 3 — Scheduling & booking

- [ ] Message templates (per course)
- [ ] WhatsApp deep-link generation + send panel
- [ ] Cal.com webhook + live schedule updates
- [ ] Google Sheet mirror (DB → Sheet)

## Phase 4 — Interviews & final notifications

- [ ] Interview notes + accept/reject
- [ ] Accepted → WhatsApp; rejected → email (Resend)
- [ ] Sheet → DB pull for human-owned fields

## Phase 5 — Hardening & polish

- [ ] Rate limiting, audit views, role management
- [ ] Docs finalization, runbook
- [ ] Optional `tools/whatsapp-bridge/` (off by default)

```

```
