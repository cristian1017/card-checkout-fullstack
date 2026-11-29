import { ApiProperty } from '@nestjs/swagger';
import type { Customer } from '../../../domain/entities/customer.entity';

export class CustomerResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'Ana Pérez' })
  fullName!: string;

  @ApiProperty({ example: 'ana.perez@example.com' })
  email!: string;

  @ApiProperty({ example: '3001234567' })
  phone!: string;

  static fromDomain(customer: Customer): CustomerResponseDto {
    return {
      id: customer.id,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
    };
  }
}
