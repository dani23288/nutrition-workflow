import { Controller, HttpCode, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { allowLocal } from '../access/access.consts';
import type { MealRequest } from '../access/access.types';
import { MealAccessGuard } from '../access/meal-access.guard';
import { ExtractionService } from './extraction.service';
import type { MealInput } from '../../../shared/meal/meal.types';
import { uploadLimits } from './extraction.consts';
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
  ) {
    return this.extraction.extract(request.mealOwner, input);
  }
}
