import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { TransactionStatus } from '../../domain/entities/transaction.entity';

@Entity('transactions')
@Check('"quantity" > 0')
@Check('"product_amount_in_cents" > 0')
@Check('"base_fee_in_cents" >= 0')
@Check('"delivery_fee_in_cents" >= 0')
@Check('"total_amount_in_cents" > 0')
export class TransactionOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80 })
  reference: string;

  @Index()
  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @Index()
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @Index()
  @Column({ name: 'delivery_id', type: 'uuid', nullable: true})
  deliveryId: string;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'product_amount_in_cents', type: 'integer' })
  productAmountInCents: number;

  @Column({ name: 'base_fee_in_cents', type: 'integer' })
  baseFeeInCents: number;

  @Column({ name: 'delivery_fee_in_cents', type: 'integer' })
  deliveryFeeInCents: number;

  @Column({ name: 'total_amount_in_cents', type: 'integer' })
  totalAmountInCents: number;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'PENDING',
  })
  status: TransactionStatus;

  @Column({
    name: 'gateway_transaction_id',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  gatewayTransactionId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}