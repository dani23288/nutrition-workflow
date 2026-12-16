import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MealAccessGuard } from './access/meal-access.guard';
import { diaryEnvironment } from './diary/diary.config';
import { DiaryController } from './diary/diary.controller';
import { DiaryService } from './diary/diary.service';
import { SupabaseClient } from './diary/supabase.client';
import { DiaryStore } from './diary/diary.store';
import { environment } from './environment';
import { ExtractionController } from './extraction/extraction.controller';
import { ExtractionService } from './extraction/extraction.service';
import { GeminiClient } from './extraction/gemini.client';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';

@Module({
  imports: [ConfigModule.forRoot({
    validate: values => ({ ...environment.parse(values), ...diaryEnvironment.parse(values) }),
  })],
  controllers: [HealthController, ExtractionController, DiaryController],
  providers: [
    ExtractionService, GeminiClient, DiaryStore, SupabaseClient, DiaryService, MealAccessGuard, HealthService,
  ],
})
export class AppModule {}
