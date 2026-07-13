import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { z, ZodTypeAny } from 'zod';

/** Parse + validate a JSON body with a Zod schema, throwing a 400 on failure. */
export async function parseBody<S extends ZodTypeAny>(c: Context, schema: S): Promise<z.infer<S>> {
  const json = await c.req.json().catch(() => {
    throw new HTTPException(400, { message: 'Invalid JSON body' });
  });
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues.map((i) => i.message).join('; ') });
  }
  return result.data;
}

export function notFound(message = 'Not found'): never {
  throw new HTTPException(404, { message });
}

export function forbidden(message = 'Forbidden'): never {
  throw new HTTPException(403, { message });
}
