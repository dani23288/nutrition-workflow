import 'reflect-metadata';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import type { DiaryEnvironment } from './diary/diary.types';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get<ConfigService<DiaryEnvironment, true>>(ConfigService);
  const publicDeployment = config.get('PUBLIC_DEPLOYMENT', { infer: true });
  if (publicDeployment) app.useStaticAssets(resolve(process.cwd(), '../client/dist'));
  await app.listen(config.get('PORT', { infer: true }), publicDeployment ? '0.0.0.0' : '127.0.0.1');
}

void bootstrap();
