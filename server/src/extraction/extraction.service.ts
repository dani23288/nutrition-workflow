import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { MealInput } from '../../../shared/meal/meal.types';
import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { DiaryStore } from '../diary/diary.store';
import { GeminiClient } from './gemini.client';
import { extractionErrors } from './extraction.errors';
import { parseMeal } from './parse-meal.utils';

@Injectable()
export class ExtractionService {
  constructor(private readonly gemini: GeminiClient, private readonly store: DiaryStore) {}

  async extract(owner: string | undefined, input: MealInput) {
    this.gemini.ensureConfigured();
    if (owner && !await this.store.reserveEstimate(owner)) {
      throw new HttpException('Daily estimate limit reached. Try again tomorrow (UTC).', HttpStatus.TOO_MANY_REQUESTS);
    }
    const reply = await this.gemini.generate(input);
    const meal = parseMeal(reply, 'text' in input ? input.text : undefined);
    if (!meal) throw extractionErrors.invalidReply();
    if (!meal.items.length) throw extractionErrors.noFood();
    return calculateNutrition(meal.items);
  }
}
