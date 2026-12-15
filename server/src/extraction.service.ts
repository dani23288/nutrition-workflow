import { GoogleGenAI } from '@google/genai';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from './environment';
import { extractionErrors, providerException } from './extraction.errors';
import type { MealInput } from './extraction.types';
import { instructions, responseJsonSchema } from './gemini.prompt';
import type { Meal } from './meal.schema';
import { parseMeal } from './parse-meal';

@Injectable()
export class ExtractionService {
  private readonly client?: GoogleGenAI;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(config: ConfigService<Environment, true>) {
    this.model = config.get('GEMINI_MODEL', { infer: true });
    this.timeoutMs = config.get('GEMINI_TIMEOUT_MS', { infer: true });
    const apiKey = config.get('GEMINI_API_KEY', { infer: true });

    // Keep health checks available before a developer configures Gemini.
    if (apiKey) {
      this.client = new GoogleGenAI({
        apiKey,
        // Each submission gets one attempt against the free quota.
        httpOptions: { retryOptions: { attempts: 1 } },
      });
    }
  }

  async extract(input: MealInput): Promise<Meal> {
    if (!this.client) throw extractionErrors.missingKey();

    const signal = AbortSignal.timeout(this.timeoutMs);
    let response;
    try {
      response = await this.client.models.generateContent({
        model: this.model,
        contents: [{ role: 'user', parts: [input] }],
        config: {
          systemInstruction: instructions,
          responseMimeType: 'application/json',
          responseJsonSchema,
          abortSignal: signal,
        },
      });
    } catch (error) {
      throw providerException(error, signal.aborted);
    }

    const meal = parseMeal(response.text ?? '', 'text' in input ? input.text : undefined);
    // A valid empty list means Gemini found no food. A malformed reply is a provider error.
    if (!meal) throw extractionErrors.invalidReply();
    if (!meal.items.length) throw extractionErrors.noFood();
    return meal;
  }
}
