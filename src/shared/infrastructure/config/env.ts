import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3003),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  AGENDA_SERVICE_URL: z.url(),
  NOTIFICACIONES_SERVICE_URL: z.url(),
  /** Tiempo máximo de espera por llamada a un servicio. */
  UPSTREAM_TIMEOUT_MS: z.coerce.number().int().min(100).max(60_000).default(4000),
  /** Reintentos solo para lecturas (GET). Las escrituras nunca se reintentan solas. */
  UPSTREAM_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
});

export type Env = z.infer<typeof schema>;

/** Falla al arrancar si falta o es inválida alguna variable. Nunca imprime valores. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuración inválida -> ${detail}`);
  }
  return parsed.data;
}
