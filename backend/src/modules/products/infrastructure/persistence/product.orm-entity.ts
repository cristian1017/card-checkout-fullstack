import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('products')
@Check('"price_in_cents" > 0')
@Check('"stock" >= 0')
export class ProductOrmEntity {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Producto 1' })
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @ApiProperty({ example: 'Descripción del producto 1' })
  @Column({ type: 'text' })
  description: string;

  @ApiProperty({ example: 'https://example.com/producto1.jpg' })
  @Column({ name: 'image_url', type: 'varchar', length: 500 })
  imageUrl: string;

  @ApiProperty({ example: 1000 })
  @Column({ name: 'price_in_cents', type: 'integer' })
  priceInCents: number;

  @ApiProperty({ example: 0 })
  @Column({ type: 'integer', default: 0 })
  stock: number;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}