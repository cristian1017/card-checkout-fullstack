import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { DeliveryStatus } from '../../domain/entities/delivery.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity('deliveries')
export class DeliveryOrmEntity {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Index({ unique: true })
  @Column({ name: 'transaction_id', type: 'uuid' })
  transactionId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Index()
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Index()
  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @ApiProperty({ example: '123 Main St' })
  @Column({ type: 'varchar', length: 220 })
  address: string;

  @ApiProperty({ example: 'New York' })
  @Column({ type: 'varchar', length: 120 })
  city: string;

  @ApiProperty({ example: 'NY' })
  @Column({ type: 'varchar', length: 120 })
  department: string;

  @ApiProperty({ example: '10001' })
  @Column({ name: 'postal_code', type: 'varchar', length: 30, nullable: true })
  postalCode: string | null;

  @ApiProperty({ example: 'PENDING_PAYMENT' })
  @Column({
    type: 'varchar',
    length: 30,
    default: 'PENDING_PAYMENT',
  })
  status: DeliveryStatus;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}