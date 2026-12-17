import { BadRequestException } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

export class SchemaPipe<T> implements PipeTransform {
  constructor(private readonly schema: ZodType<T>, private readonly message: string) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) throw new BadRequestException(this.message);
    return result.data;
  }
}
