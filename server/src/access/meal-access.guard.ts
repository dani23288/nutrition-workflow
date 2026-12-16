import { diaryDisabled } from '../../../shared/diary/diary.consts';
import { HttpException, HttpStatus, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { DiaryEnvironment } from '../diary/diary.types';
import type { MealRequest } from './access.types';
import { allowLocal, minuteMs, requestsPerMinute } from './access.consts';
import { validCredentials } from './access.utils';

@Injectable()
export class MealAccessGuard implements CanActivate {
  private minuteStarted = 0;
  private requests = 0;

  constructor(
    private readonly config: ConfigService<DiaryEnvironment, true>,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const request = http.getRequest<MealRequest>();
    http.getResponse<{ setHeader(name: string, value: string): void }>().setHeader('Cache-Control', 'no-store');
    const owner = this.config.get('MEAL_OWNER', { infer: true });
    const password = this.config.get('MEAL_PASSWORD', { infer: true });
    if (!owner || !password) {
      if (this.reflector.get<boolean>(allowLocal, context.getClass())) return true;
      throw new NotFoundException({ code: diaryDisabled, message: 'The meal diary is not configured.' });
    }

    if (!validCredentials(request.headers.authorization, owner, password)) {
      throw new UnauthorizedException('Sign in with the meal diary owner and password.');
    }
    request.mealOwner = owner;

    const now = Date.now();
    if (now - this.minuteStarted >= minuteMs) {
      this.minuteStarted = now;
      this.requests = 0;
    }
    if (++this.requests > requestsPerMinute) {
      throw new HttpException('Too many meal requests. Wait a minute and try again.', HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }
}
