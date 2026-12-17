import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { CorrectionRequest, CorrectionResponse, MealEstimate, MealInput } from '../../../shared/meal/meal.types';
import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { DiaryStore } from '../diary/diary.store';
import { GeminiClient } from './gemini.client';
import { extractionErrors } from './extraction.errors';
import { dailyLimitError } from './extraction.consts';
import { parseMeal, parseMealCorrection } from './parse-meal.utils';

@Injectable()
export class ExtractionService {
  constructor(private readonly gemini: GeminiClient, private readonly store: DiaryStore) {}

  private async generateEstimate(owner: string | undefined, generate: () => Promise<string>): Promise<string> {
    this.gemini.ensureConfigured();
    if (owner && !await this.store.reserveEstimate(owner)) {
      throw new HttpException(dailyLimitError, HttpStatus.TOO_MANY_REQUESTS);
    }
    return generate();
  }

  async extractMeal(owner: string | undefined, input: MealInput): Promise<MealEstimate> {
    const reply = await this.generateEstimate(owner, () => this.gemini.generate(input));
    const meal = parseMeal(reply, 'text' in input ? input.text : undefined);
    if (!meal) throw extractionErrors.invalidReply();
    if (!meal.items.length) throw extractionErrors.noFood();
    return calculateNutrition(meal.items);
  }

  async reAnalyzeMeal(owner: string | undefined, { names }: CorrectionRequest): Promise<CorrectionResponse> {
    const reply = await this.generateEstimate(owner, () => this.gemini.estimateCorrections(names));
    const nutritionPer100g = parseMealCorrection(reply, names);
    if (!nutritionPer100g) throw extractionErrors.invalidCorrection();
    return { nutritionPer100g };
  }
}
