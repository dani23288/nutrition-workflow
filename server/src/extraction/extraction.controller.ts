import { Body, Controller, HttpCode, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { allowLocal } from '../access/access.consts';
import type { MealRequest } from '../access/access.types';
import { MealAccessGuard } from '../access/meal-access.guard';
import { ExtractionService } from './extraction.service';
import { correctionRequestSchema } from '../../../shared/meal/meal.schema';
import type { CorrectionRequest, CorrectionResponse, MealEstimate, MealInput } from '../../../shared/meal/meal.types';
import { SchemaPipe } from '../validation/schema.pipe';
import { correctionInputError, uploadLimits } from './extraction.consts';
import { MealSource } from './meal-source.decorator';
import { InputPipe } from './input.pipe';

@Controller('api/meals')
@UseGuards(MealAccessGuard)
@SetMetadata(allowLocal, true)
export class ExtractionController {
  constructor(private readonly extraction: ExtractionService) {}

  @Post('extract')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('photo', { limits: uploadLimits }))
  extract(
    @Req() request: MealRequest,
    @MealSource(InputPipe) input: MealInput,
  ): Promise<MealEstimate> {
    return this.extraction.extractMeal(request.mealOwner, input);
  }

  @Post('reanalyze')
  @HttpCode(200)
  reAnalyze(
    @Req() request: MealRequest,
    @Body(new SchemaPipe(correctionRequestSchema, correctionInputError)) input: CorrectionRequest,
  ): Promise<CorrectionResponse> {
    return this.extraction.reAnalyzeMeal(request.mealOwner, input);
  }
}
