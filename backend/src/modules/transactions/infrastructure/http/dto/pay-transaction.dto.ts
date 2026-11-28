import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class PayTransactionDto {
  @ApiProperty({
    example: 'tok_test_1234567890',
    description: 'Token de tarjeta generado en Sandbox',
  })
  @IsString()
  @IsNotEmpty()
  cardToken: string;

  @ApiProperty({
    example: 1,
    minimum: 1,
    maximum: 36,
    description: 'Número de cuotas (1 a 36)',
  })
  @IsInt()
  @Min(1)
  @Max(36)
  installments: number;

  @ApiPropertyOptional({
    example: 'eyJhbGciOiJIUzI1NiJ9...',
    description: 'Token de aceptación opcional de la pasarela',
  })
  @IsOptional()
  @IsString()
  acceptanceToken?: string;
}