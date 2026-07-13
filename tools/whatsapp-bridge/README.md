# WhatsApp bridge (OPTIONAL — disabled by default)

> ⚠️ **Read this before enabling.** Automating a **personal** WhatsApp account (via
> `whatsapp-web.js`, Baileys, etc.) **violates WhatsApp's Terms of Service** and can get your
> number **banned**. The default, supported flow in this project is the **deep-link** approach:
> the dashboard generates `wa.me` links and the admin sends each message manually from their own
> WhatsApp. That flow needs no bridge and carries no ToS risk.

This folder is a placeholder for an _opt-in_, self-hosted companion that could auto-send the
messages the dashboard prepares. It is intentionally **not implemented** and **not wired** into
the app. If you choose to build it later:

- It must run on a machine you control (not Cloudflare Workers — Workers can't hold a session).
- It would scan a WhatsApp Web QR once and expose a small **authenticated** local endpoint that
  the dashboard calls with `{ phone, message }`.
- Keep it behind a feature flag that is OFF by default, and document the ToS risk in-app.

No code here is required for the product to function.
