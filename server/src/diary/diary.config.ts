import { ownerLimit, passwordLimit } from '../../../shared/diary/diary.consts';
import { z } from 'zod';

export const diaryEnvironment = z.object({
  MEAL_OWNER: z.string().max(ownerLimit).regex(/^[A-Za-z0-9._-]+$/).optional().or(z.literal('').transform(() => undefined)),
  MEAL_PASSWORD: z.string().min(1).max(passwordLimit).optional().or(z.literal('').transform(() => undefined)),
  SUPABASE_URL: z.url({ protocol: /^https$/ }).optional().or(z.literal('').transform(() => undefined)),
  SUPABASE_SECRET_KEY: z.string().startsWith('sb_secret_').optional().or(z.literal('').transform(() => undefined)),
  MEAL_DAILY_LIMIT: z.coerce.number().int().min(1).max(100).default(20),
  PUBLIC_DEPLOYMENT: z.stringbool().default(false),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
}).superRefine((config, context) => {
  const credentials = [config.MEAL_OWNER, config.MEAL_PASSWORD, config.SUPABASE_URL, config.SUPABASE_SECRET_KEY];
  if ((config.PUBLIC_DEPLOYMENT || credentials.some(Boolean)) && !credentials.every(Boolean)) {
    context.addIssue({ code: 'custom', message: 'Configure the meal owner, password, and Supabase URL and secret key together.' });
  }
});
