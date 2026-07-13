/** Render a template body/subject by replacing {{placeholder}} tokens. */
export function renderTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => {
    const value = vars[key];
    return value === undefined ? '' : String(value);
  });
}

/**
 * Build a ToS-safe WhatsApp deep link that opens the chat with a pre-filled message.
 * The admin presses send from their own account (no automation of the account).
 */
export function buildWhatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
