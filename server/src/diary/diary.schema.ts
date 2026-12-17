import { z } from 'zod';
import { isLocalDay } from './diary.utils';

export const dayQuery = z.strictObject({ start: z.iso.datetime(), end: z.iso.datetime() }).refine(isLocalDay);
export const saveId = z.uuid();
export const reservationSchema = z.boolean();
export const estimateUsageSchema = z.array(z.object({ requests: z.number().int().nonnegative() })).max(1);
