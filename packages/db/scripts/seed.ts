/**
 * Seeds the first `owner` admin.
 *
 * Usage (PowerShell):
 *   $env:AAF_ADMIN_EMAIL="you@example.com"; $env:AAF_ADMIN_PASSWORD="a-strong-password"; \
 *   $env:AAF_ADMIN_NAME="You"; pnpm --filter @aaf/db seed
 *
 * Add `--remote` as an argument to seed the deployed D1 instead of the local one.
 */
import { execFileSync } from 'node:child_process';
import { webcrypto as crypto } from 'node:crypto';

const PBKDF2_ITERATIONS = 210_000;

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt.buffer)}$${toHex(bits)}`;
}

async function main() {
  const email = process.env.AAF_ADMIN_EMAIL;
  const password = process.env.AAF_ADMIN_PASSWORD;
  const name = process.env.AAF_ADMIN_NAME ?? 'Owner';
  const remote = process.argv.includes('--remote');

  if (!email || !password) {
    console.error('Set AAF_ADMIN_EMAIL and AAF_ADMIN_PASSWORD environment variables.');
    process.exit(1);
  }

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(password);
  const createdAt = Math.floor(Date.now() / 1000);

  const sql =
    `INSERT INTO admins (id, email, name, password_hash, role, created_at) ` +
    `VALUES ('${id}', '${email.replace(/'/g, "''")}', '${name.replace(/'/g, "''")}', ` +
    `'${passwordHash}', 'owner', ${createdAt});`;

  const args = ['d1', 'execute', 'aaf', remote ? '--remote' : '--local', '--command', sql];
  execFileSync('wrangler', args, { stdio: 'inherit', shell: true });
  console.log(`Seeded owner admin: ${email}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
