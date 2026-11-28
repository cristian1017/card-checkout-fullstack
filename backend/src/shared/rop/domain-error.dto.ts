import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { DomainErrorCode } from './domain-error';

export class DomainErrorResponseDto {
  @ApiProperty({
    enum: [
      'VALIDATION_ERROR',
      'NOT_FOUND',
      'OUT_OF_STOCK',
      'CONFLICT',
      'PAYMENT_FAILED',
      'EXTERNAL_GATEWAY_ERROR',
    ],
    example: 'NOT_FOUND',
  })
  code: DomainErrorCode;

  @ApiProperty({ example: 'Producto 123 no encontrado' })
  message: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  details: Record<string, unknown> | undefined = undefined;
}