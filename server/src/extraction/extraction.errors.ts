import { ApiError } from '@google/genai';
import {
  BadGatewayException, GatewayTimeoutException, HttpException, HttpStatus,
  ServiceUnavailableException, UnprocessableEntityException,
} from '@nestjs/common';

const accessDenied = () =>
  new ServiceUnavailableException('Check the Gemini key and project access on the server.');

// Create a fresh exception per request and keep provider details out of API responses.
const providerErrors: Partial<Record<number, () => HttpException>> = {
  [HttpStatus.UNAUTHORIZED]: accessDenied,
  [HttpStatus.FORBIDDEN]: accessDenied,
  [HttpStatus.TOO_MANY_REQUESTS]: () =>
    new HttpException('Gemini quota reached. Try again later.', HttpStatus.TOO_MANY_REQUESTS),
  [HttpStatus.GATEWAY_TIMEOUT]: () =>
    new GatewayTimeoutException('Meal analysis timed out. Please try again.'),
};

export function providerException(error: unknown, timedOut: boolean): HttpException {
  const status = error instanceof ApiError ? error.status : HttpStatus.BAD_GATEWAY;
  const createException = providerErrors[timedOut ? HttpStatus.GATEWAY_TIMEOUT : status];
  return createException?.() ?? new BadGatewayException('Gemini could not analyze this meal. Please try again.');
}

export const extractionErrors = {
  missingKey: () => new ServiceUnavailableException('Set GEMINI_API_KEY in server/.env and restart the API.'),
  invalidReply: () => new BadGatewayException('The meal estimate was incomplete. Please try again.'),
  invalidCorrection: () => new BadGatewayException('Could not estimate nutrition for every revised food. Check the names and try again.'),
  noFood: () => new UnprocessableEntityException('No foods recognized. Try a clearer photo or description.'),
};
