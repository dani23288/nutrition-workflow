import type { z } from 'zod';
import type { environment } from './environment';

export type Environment = z.infer<typeof environment>;
