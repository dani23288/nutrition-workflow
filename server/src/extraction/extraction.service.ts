import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { CorrectionRequest, MealInput } from '../../../shared/meal/meal.types';
import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { DiaryStore } from '../diary/diary.store';
import { GeminiClient } from './gemini.client';
import { extractionErrors } from './extraction.errors';
import { dailyLimitError } from './extraction.consts';
import { parseCorrection, parseMeal } from './parse-meal.utils';

@Injectable()
export class ExtractionService {
  constructor(private readonly gemini: GeminiClient, private readonly store: DiaryStore) {}

  private async reserve(owner?: string) {
    this.gemini.ensureConfigured();
    if (owner && !await this.store.reserveEstimate(owner)) {
      throw new HttpException(dailyLimitError, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  async extract(owner: string | undefined, input: MealInput) {
    await this.reserve(owner);
    const reply = await this.gemini.generate(input);
    const meal = parseMeal(reply, 'text' in input ? input.text : undefined);
    if (!meal) throw extractionErrors.invalidReply();
    if (!meal.items.length) throw extractionErrors.noFood();
    return calculateNutrition(meal.items);
  }

  async reanalyze(owner: string | undefined, { names }: CorrectionRequest) {
    await this.reserve(owner);
    const reply = await this.gemini.estimateCorrections(names);
    const nutritionPer100g = parseCorrection(reply, names);
    if (!nutritionPer100g) throw extractionErrors.invalidCorrection();
    return { nutritionPer100g };
  }
}
