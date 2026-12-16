import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // Data
  WAYPADI_DATA_FILE: z.string().optional(),

  // API base URLs
  API_BASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_API_BASE_URL: z.string().url().optional(),

  // Auth
  NEXT_PUBLIC_AUTH_ENABLED: z.string().optional(),

  // Payment provider (server-only — never exposed to the browser)
  PAYMENT_PROVIDER: z.string().optional(),
  PAYMENT_SECRET_KEY: z.string().optional(),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),

  // Maps / routing (public — used by map components in the browser)
  NEXT_PUBLIC_MAPS_PROVIDER: z.string().optional(),
  NEXT_PUBLIC_MAPS_API_KEY: z.string().optional(),

  // Feature flags
  NEXT_PUBLIC_ENABLE_REQUESTS: z.string().optional(),
  NEXT_PUBLIC_ENABLE_OFFERS: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Invalid environment variables: ${parsed.error.message}`);
    }
    // In dev, return safe defaults for missing vars.
    return {
      NODE_ENV: (process.env.NODE_ENV as Env['NODE_ENV']) || 'development',
      WAYPADI_DATA_FILE: process.env.WAYPADI_DATA_FILE,
      NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    };
  }
  return parsed.data;
}

export const env = loadEnv();

/** `true` when the client-side auth flow is active. */
export const authEnabled =
  env.NEXT_PUBLIC_AUTH_ENABLED === 'true' ||
  env.NEXT_PUBLIC_AUTH_ENABLED === '1';

/** `true` when the ride-request marketplace feature is enabled. */
export const requestsEnabled =
  env.NEXT_PUBLIC_ENABLE_REQUESTS !== 'false' &&
  env.NEXT_PUBLIC_ENABLE_REQUESTS !== '0';

/** `true` when the driver-offer feature is enabled. */
export const offersEnabled =
  env.NEXT_PUBLIC_ENABLE_OFFERS !== 'false' &&
  env.NEXT_PUBLIC_ENABLE_OFFERS !== '0';

/** Active maps provider, lower-cased ('google', 'geoapify', 'ors', or empty). */
export const mapsProvider = (
  env.NEXT_PUBLIC_MAPS_PROVIDER ?? ''
).toLowerCase();

/** Public API key for the active maps provider (may be empty). */
export const mapsApiKey = env.NEXT_PUBLIC_MAPS_API_KEY ?? '';
