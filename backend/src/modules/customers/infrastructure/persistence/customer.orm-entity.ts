import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('customers')
export class CustomerOrmEntity {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'John Doe' })
  @Column({ name: 'full_name', type: 'varchar', length: 160 })
  fullName: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 180 })
  email: string;
  
  @ApiProperty({ example: '+1234567890' })
  @Column({ type: 'varchar', length: 40 })
  phone: string;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
  
  @ApiProperty({ example: '2023-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}