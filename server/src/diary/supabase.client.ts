import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ZodType } from 'zod';
import type { DiaryEnvironment } from './diary.types';
import { diaryTimeoutMs } from './diary.consts';

@Injectable()
export class SupabaseClient {
  constructor(private readonly config: ConfigService<DiaryEnvironment, true>) {}

  async request<T>(schema: ZodType<T>, path: string, init?: RequestInit): Promise<T> {
    const url = this.config.get('SUPABASE_URL', { infer: true });
    const key = this.config.get('SUPABASE_SECRET_KEY', { infer: true });
    if (!url || !key) throw new ServiceUnavailableException('The meal diary is not configured.');

    try {
      const response = await fetch(new URL('/rest/v1/' + path, url), {
        ...init,
        redirect: 'error',
        headers: { apikey: key, 'Content-Type': 'application/json', ...init?.headers },
        signal: AbortSignal.timeout(diaryTimeoutMs),
      });
      if (response.ok) return schema.parse(await response.json());
    } catch {
      // Avoid exposing Supabase error bodies, credentials, or meal data.
    }
    throw new ServiceUnavailableException('Could not reach the meal diary. Please try again.');
  }
}
