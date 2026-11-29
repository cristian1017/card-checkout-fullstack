import { ApiProperty } from '@nestjs/swagger';
import type { Delivery } from '../../../domain/entities/delivery.entity';

export class DeliveryResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  transactionId!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  customerId!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  productId!: string;

  @ApiProperty({ example: 'Carrera 43A # 1-50, Apto 802' })
  address!: string;

  @ApiProperty({ example: 'Medellín' })
  city!: string;

  @ApiProperty({ example: 'Antioquia' })
  department!: string;

  @ApiProperty({ example: '050021', nullable: true })
  postalCode!: string | null;

  @ApiProperty({
    enum: ['PENDING_PAYMENT', 'ASSIGNED', 'CANCELLED'],
    example: 'ASSIGNED',
  })
  status!: Delivery['status'];

  static fromDomain(delivery: Delivery): DeliveryResponseDto {
    return {
      id: delivery.id,
      transactionId: delivery.transactionId,
      customerId: delivery.customerId,
      productId: delivery.productId,
      address: delivery.address,
      city: delivery.city,
      department: delivery.department,
      postalCode: delivery.postalCode,
      status: delivery.status,
    };
  }
}
