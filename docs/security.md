# Security

## Principles

1. **PII never reaches the AI.** Redaction is enforced server-side in the Worker, derived from
   `form_fields`. The dashboard cannot bypass it — the AI call is built from
   `redacted_answers_json` only.
2. **Least privilege.** The Google service account is scoped to the specific spreadsheet(s).
   Cal.com/Resend keys are stored as secrets and never exposed to the browser.
3. **Everything auditable.** Every mutation writes an `audit_log` row (actor, action, entity).

## Authentication & authorization

- **Email + password**, multi-admin. Passwords hashed with **PBKDF2-HMAC-SHA-256 via WebCrypto**
  (high iteration count, per-user random salt). No plaintext passwords stored or logged.
- **Sessions:** opaque random token issued on login, stored hashed in the `sessions` table,
  sent to the browser as an `HttpOnly`, `Secure`, `SameSite` cookie. Server validates + checks
  expiry on each request.
- **Roles:** `owner` (can manage admins) and `admin`. Route middleware enforces role.
- **First admin bootstrap:** created via a one-time seed command / invite, not a public signup.

## Secrets management

| Secret                               | Where                    |
| ------------------------------------ | ------------------------ |
| AI provider API key(s)               | Cloudflare Worker secret |
| Google service account JSON (or key) | Cloudflare Worker secret |
| Resend API key                       | Cloudflare Worker secret |
| Cal.com webhook signing secret       | Cloudflare Worker secret |
| Session signing / hash pepper        | Cloudflare Worker secret |

Nothing sensitive is committed. `.dev.vars` / `.env*` are gitignored; `*.example` files document
the required keys.

## Transport & API hardening

- HTTPS everywhere (Vercel + Cloudflare).
- CORS locked to the dashboard origin(s).
- Input validation with Zod on every endpoint (shared schemas in `packages/shared`).
- Rate limiting on auth and scoring endpoints.
- Webhook endpoints verify signatures (Cal.com) before trusting payloads.

## Data handling

- `contact_hash` is a salted hash used only for cross-course matching; raw email/phone stay in
  `full_answers_json` and are never sent off-platform except for the explicit rejection email
  (Resend) and the WhatsApp deep link the admin themselves sends.
- Redacted vs. raw separation is a hard boundary at the service layer.

## Threat notes

- **WhatsApp:** we deliberately avoid automating a personal account. Deep links keep sending
  under the human admin, avoiding ToS violations and account bans. The optional local bridge is
  isolated in `tools/` and disabled by default with an explicit warning.
- **Prompt-injection via applicant answers:** the scoring prompt treats applicant text as data,
  instructs the model to ignore embedded instructions, and validates the returned score is a
  number in `0..100`.
