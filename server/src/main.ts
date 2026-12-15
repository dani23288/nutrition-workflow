import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { environment } from './environment';
import { MealsController } from './meals.controller';
import { ExtractionService } from './extraction.service';

@Controller('api')
class HealthController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [ConfigModule.forRoot({ validate: values => environment.parse(values) })],
  controllers: [HealthController, MealsController],
  providers: [ExtractionService],
})
export class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000, '127.0.0.1');
}

// Tests import AppModule and start their own server on an available port.
if (require.main === module) {
  void bootstrap();
}
