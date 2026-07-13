# Local setup & deployment

## Prerequisites

- Node.js 20+
- pnpm 9+
- A Cloudflare account (Workers + D1) and `wrangler` CLI
- A Vercel account (for the dashboard)
- A Google Cloud service account with the Sheets API enabled
- A Cal.com account and a Resend account
- An AI provider key (Anthropic Claude and/or OpenAI)

## Install

```bash
pnpm install
```

## Credentials checklist

| Credential | Needed for | Required to start? | Where it goes |
|---|---|---|---|
| `SESSION_PEPPER` (random) | Signing session tokens | **Yes** | `apps/api/.dev.vars` |
| `CONTACT_HASH_SALT` (random) | Cross-course matching hash | **Yes** | `apps/api/.dev.vars` |
| D1 database id | The database | **Yes** | `apps/api/wrangler.toml` |
| `ANTHROPIC_API_KEY` **or** `OPENAI_API_KEY` | Step 2 (AI scoring) | Only for scoring | `apps/api/.dev.vars` |
| `GOOGLE_SA_EMAIL` + `GOOGLE_SA_PRIVATE_KEY` | Step 1 import + Sheets mirror | Only for import/mirror | `apps/api/.dev.vars` |
| `CALCOM_WEBHOOK_SECRET` | Step 4 (booking webhook) | Only for booking | `apps/api/.dev.vars` |
| `RESEND_API_KEY` | Step 6 (rejection emails) | Only for emails | `apps/api/.dev.vars` |
| WhatsApp | Steps 3 & 6 | **None** (deep links) | — |
| `NEXT_PUBLIC_API_BASE_URL` | Dashboard → API | **Yes** | `apps/web/.env.local` |

You can boot the whole app with just the four **Yes** items and log in / create courses /
templates. Add the others when you test those specific steps.

**Generate the two random secrets** (any method); e.g. with Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Getting each external credential

- **Anthropic:** console.anthropic.com → API keys → create key (`ANTHROPIC_API_KEY`).
- **OpenAI:** platform.openai.com → API keys → create key (`OPENAI_API_KEY`).
- **Google service account:** Google Cloud Console → create project → enable **Google Sheets API**
  → create a **Service Account** → add a **JSON key**. Use `client_email` as `GOOGLE_SA_EMAIL`
  and `private_key` as `GOOGLE_SA_PRIVATE_KEY`. **Share the target spreadsheet with that
  `client_email`** (Viewer to read, Editor to write the mirror).
  > For `GOOGLE_SA_PRIVATE_KEY`, put it on a single line with the newlines escaped as `\n`
  > (the app converts `\n` back to real newlines). Example:
  > `GOOGLE_SA_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"`
- **Cal.com:** Settings → Developer → Webhooks → add webhook to
  `http://localhost:8787/api/webhooks/calcom` (local) → copy the signing secret.
- **Resend:** resend.com → API Keys → create key; verify a sending domain for production.

## Environment variables

### apps/api (Cloudflare Worker) — `apps/api/.dev.vars`

```
AI_PROVIDER=claude            # or openai
ANTHROPIC_API_KEY=...
OPENAI_API_KEY=...
GOOGLE_SA_EMAIL=...           # service account email
GOOGLE_SA_PRIVATE_KEY=...     # PEM, newlines escaped
RESEND_API_KEY=...
CALCOM_WEBHOOK_SECRET=...
SESSION_PEPPER=...            # random string
CONTACT_HASH_SALT=...         # random string
DASHBOARD_ORIGIN=http://localhost:3000
```

D1 binding is configured in `apps/api/wrangler.toml`.

### apps/web (Next.js) — `apps/web/.env.local`

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8787
```

Copy the `.example` files and fill them in:

```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/web/.env.local.example apps/web/.env.local
```

## Database (D1)

```bash
# create the D1 database (once) and copy the id into wrangler.toml
wrangler d1 create aaf

# apply migrations locally / remotely
pnpm --filter @aaf/db migrate:local
pnpm --filter @aaf/db migrate:remote

# seed the first owner admin
pnpm --filter @aaf/db seed
```

## Run

```bash
pnpm --filter @aaf/api dev     # http://localhost:8787
pnpm --filter @aaf/web dev     # http://localhost:3000
```

## Deploy

- **API:** `pnpm --filter @aaf/api deploy` (wrangler → Cloudflare). Set secrets with
  `wrangler secret put <NAME>`.
- **Web:** connect the repo to Vercel, set `NEXT_PUBLIC_API_BASE_URL` to the deployed Worker URL.

## Google service account

1. Create a service account, enable the Google Sheets API.
2. Share the target spreadsheet with the service account email.
3. Put `GOOGLE_SA_EMAIL` and `GOOGLE_SA_PRIVATE_KEY` in the Worker secrets.

## Cal.com

1. Create an event type for interviews.
2. Add a webhook pointing to `https://<your-worker>/api/webhooks/calcom` with the booking events.
3. Put the signing secret in `CALCOM_WEBHOOK_SECRET`.

## Optional WhatsApp bridge

See `tools/whatsapp-bridge/README.md`. Disabled by default; use at your own risk (WhatsApp ToS).
