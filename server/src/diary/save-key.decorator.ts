import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { OwnerRequest } from './diary.types';

export const SaveKey = createParamDecorator((_: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<OwnerRequest>().headers['idempotency-key']);
