import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { AnalysisQuota, DiaryMeals, SavedMeal } from '../../../shared/diary/diary.types';
import { SaveKey } from './save-key.decorator';
import { reviewedMealSchema } from '../../../shared/nutrition/nutrition.schema';
import type { ReviewedMeal } from '../../../shared/nutrition/nutrition.types';
import { MealAccessGuard } from '../access/meal-access.guard';
import { SchemaPipe } from '../validation/schema.pipe';
import { dayQuery, saveId } from './diary.schema';
import { DiaryService } from './diary.service';
import type { DayQuery, OwnerRequest } from './diary.types';

@Controller('api/meals')
@UseGuards(MealAccessGuard)
export class DiaryController {
  constructor(private readonly diary: DiaryService) {}

  @Get()
  list(
    @Req() request: OwnerRequest,
    @Query(new SchemaPipe(dayQuery, 'Provide the start and end of a single local day.')) day: DayQuery,
  ): Promise<DiaryMeals> {
    return this.diary.list(request.mealOwner, day);
  }

  @Get('quota')
  quota(@Req() request: OwnerRequest): Promise<AnalysisQuota> {
    return this.diary.getQuota(request.mealOwner);
  }

  @Post()
  save(
    @Req() request: OwnerRequest,
    @SaveKey(new SchemaPipe(saveId, 'Provide a valid save ID.')) key: string,
    @Body(new SchemaPipe(reviewedMealSchema, 'Provide confirmed items.')) meal: ReviewedMeal,
  ): Promise<SavedMeal> {
    return this.diary.saveMeal(request.mealOwner, key, meal);
  }
}
