import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { ExtractionRequest } from './extraction.types';

export const MealSource = createParamDecorator((_: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<ExtractionRequest>());
