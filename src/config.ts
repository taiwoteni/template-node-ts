import { z } from 'zod';

/** Treats an empty variable (as Compose passes for an unset `${VAR:-}`) as not set. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** Optional. When set, items are stored in PostgreSQL and migrations run on start. */
  DATABASE_URL: optional(z.url({ protocol: /^postgres(ql)?$/ })),
  /** Optional. Started by the `redis` Compose profile; nothing in the sample uses it yet. */
  REDIS_URL: optional(z.url({ protocol: /^rediss?$/ })),
});

export type Config = z.infer<typeof schema>;

export class ConfigError extends Error {
  override name = 'ConfigError';
}

/** Parses and validates the environment once, at startup. Fails with every problem listed. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    throw new ConfigError(`Invalid configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** The config with any password in a URL replaced, safe to print or log. */
export function redact(config: Config): Record<string, string | number | undefined> {
  const hidePassword = (value: string | undefined) => {
    if (value === undefined) return undefined;
    const url = new URL(value);
    if (url.password) url.password = '***';
    return url.toString();
  };
  return {
    ...config,
    DATABASE_URL: hidePassword(config.DATABASE_URL),
    REDIS_URL: hidePassword(config.REDIS_URL),
  };
}
