import { z } from 'zod';

// Defaults keep existing installations with only an API key working.
export const environment = z.object({
  GEMINI_API_KEY: z.string().trim().optional(),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.1-flash-lite'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().max(2_147_483_647).default(30_000),
});

export type Environment = z.infer<typeof environment>;
