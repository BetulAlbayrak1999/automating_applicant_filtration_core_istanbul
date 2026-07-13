import type { Database } from '@aaf/db';
import type { AdminPublic } from '@aaf/shared';

/** Bindings and secrets available to the Worker (see wrangler.toml + .dev.vars). */
export interface Bindings {
  DB: D1Database;
  AI_PROVIDER: string;
  ANTHROPIC_API_KEY?: string;
  OPENAI_API_KEY?: string;
  GOOGLE_SA_EMAIL?: string;
  GOOGLE_SA_PRIVATE_KEY?: string;
  RESEND_API_KEY?: string;
  CALCOM_WEBHOOK_SECRET?: string;
  SESSION_PEPPER: string;
  CONTACT_HASH_SALT: string;
  DASHBOARD_ORIGIN: string;
}

/** Per-request values set by middleware. */
export interface Variables {
  db: Database;
  admin: AdminPublic;
}

export type AppEnv = { Bindings: Bindings; Variables: Variables };
