import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CustomerOrmEntity } from '../../../customers/infrastructure/persistence/customer.orm-entity';
import { DeliveryOrmEntity } from '../../../deliveries/infrastructure/persistence/delivery.orm-entity';
import { ProductOrmEntity } from '../../../products/infrastructure/persistence/product.orm-entity';
import { Transaction } from '../../domain/entities/transaction.entity';
import type {
  CreatePendingCheckoutInput,
  CreatePendingCheckoutOutcome,
  SettlePaymentAtomicInput,
  SettlePaymentAtomicOutcome,
  TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';
import { TransactionOrmEntity } from './transaction.orm-entity';

@Injectable()
export class TypeOrmTransactionRepository implements TransactionRepositoryPort {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(TransactionOrmEntity)
    private readonly ormRepository: Repository<TransactionOrmEntity>,
  ) {}

  async findById(id: string): Promise<Transaction | null> {
    const row = await this.ormRepository.findOne({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async createPendingCheckout(
    input: CreatePendingCheckoutInput,
  ): Promise<CreatePendingCheckoutOutcome> {
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(ProductOrmEntity);
      const customerRepo = manager.getRepository(CustomerOrmEntity);
      const deliveryRepo = manager.getRepository(DeliveryOrmEntity);
      const txRepo = manager.getRepository(TransactionOrmEntity);

      console.log('Creating pending checkout with input:', input);

      const product = await productRepo.findOne({
        where: { id: input.productId },
      });
      console.log('Found product:', product);
      if (!product) {
        return { ok: false, reason: 'PRODUCT_NOT_FOUND' };
      }
      if (product.stock < input.quantity) {
        return { ok: false, reason: 'OUT_OF_STOCK' };
      }

      const normalizedEmail = input.customer.email.trim().toLowerCase();
      console.log('Normalized email:', normalizedEmail);
      let customer = await customerRepo.findOne({
        where: { email: normalizedEmail },
      });
      console.log('Found customer:', customer);

      if (customer) {
        customer.fullName = input.customer.fullName.trim();
        customer.phone = input.customer.phone.trim();
        customer = await customerRepo.save(customer);
      } else {
        customer = await customerRepo.save(
          customerRepo.create({
            fullName: input.customer.fullName.trim(),
            email: normalizedEmail,
            phone: input.customer.phone.trim(),
          }),
        );
      }

      const amounts = Transaction.calculateAmounts({
        unitPriceInCents: product.priceInCents,
        quantity: input.quantity,
        baseFeeInCents: input.baseFeeInCents,
        deliveryFeeInCents: input.deliveryFeeInCents,
      });

      const txEntity = txRepo.create({
        reference: input.reference,
        productId: product.id,
        customerId: customer.id,
        deliveryId: '00000000-0000-0000-0000-000000000000',
        quantity: input.quantity,
        productAmountInCents: amounts.productAmountInCents,
        baseFeeInCents: amounts.baseFeeInCents,
        deliveryFeeInCents: amounts.deliveryFeeInCents,
        totalAmountInCents: amounts.totalAmountInCents,
        status: 'PENDING',
        gatewayTransactionId: null,
      });

      const savedTx = await txRepo.save(txEntity);

      const deliveryEntity = deliveryRepo.create({
        transactionId: savedTx.id,
        customerId: customer.id,
        productId: product.id,
        address: input.delivery.address.trim(),
        city: input.delivery.city.trim(),
        department: input.delivery.department.trim(),
        postalCode: input.delivery.postalCode?.trim() || null,
        status: 'PENDING_PAYMENT',
      });

      const savedDelivery = await deliveryRepo.save(deliveryEntity);
      savedTx.deliveryId = savedDelivery.id;
      const finalizedTx = await txRepo.save(savedTx);

      return {
        ok: true,
        data: {
          transaction: this.toDomain(finalizedTx),
          deliveryId: savedDelivery.id,
          customerId: customer.id,
        },
      };
    });
  }

  async settlePaymentAtomic(
    input: SettlePaymentAtomicInput,
  ): Promise<SettlePaymentAtomicOutcome> {
    return this.dataSource.transaction(async (manager) => {
      const txRepo = manager.getRepository(TransactionOrmEntity);
      const deliveryRepo = manager.getRepository(DeliveryOrmEntity);
      const productRepo = manager.getRepository(ProductOrmEntity);

      const tx = await txRepo.findOne({ where: { id: input.transactionId } });
      if (!tx) {
        return { ok: false, reason: 'TRANSACTION_NOT_FOUND' };
      }
      if (tx.status !== 'PENDING') {
        return { ok: false, reason: 'TRANSACTION_NOT_PENDING' };
      }

      let updatedStock: number | null = null;
      const nextDeliveryStatus: 'ASSIGNED' | 'CANCELLED' =
        input.status === 'APPROVED' ? 'ASSIGNED' : 'CANCELLED';

      if (input.status === 'APPROVED') {
        const decrementResult = await productRepo
          .createQueryBuilder()
          .update(ProductOrmEntity)
          .set({ stock: () => `"stock" - :qty` })
          .where('"id" = :productId AND "stock" >= :qty', {
            productId: tx.productId,
            qty: tx.quantity,
          })
          .returning(['stock'])
          .execute();

        const updatedRow = decrementResult.raw?.[0] as
          | { stock?: number }
          | undefined;

        if (!updatedRow || typeof updatedRow.stock !== 'number') {
          return { ok: false, reason: 'INSUFFICIENT_STOCK_ON_SETTLEMENT' };
        }

        updatedStock = updatedRow.stock;
      }

      tx.status = input.status;
      tx.gatewayTransactionId = input.gatewayTransactionId;
      const savedTx = await txRepo.save(tx);

      const delivery = await deliveryRepo.findOne({
        where: { transactionId: tx.id },
      });
      if (delivery) {
        delivery.status = nextDeliveryStatus;
        await deliveryRepo.save(delivery);
      }

      return {
        ok: true,
        data: {
          transaction: this.toDomain(savedTx),
          deliveryStatus: nextDeliveryStatus,
          updatedStock,
        },
      };
    });
  }

  private toDomain(row: TransactionOrmEntity): Transaction {
    return new Transaction({
      id: row.id,
      reference: row.reference,
      productId: row.productId,
      customerId: row.customerId,
      deliveryId: row.deliveryId,
      quantity: row.quantity,
      productAmountInCents: row.productAmountInCents,
      baseFeeInCents: row.baseFeeInCents,
      deliveryFeeInCents: row.deliveryFeeInCents,
      totalAmountInCents: row.totalAmountInCents,
      status: row.status,
      gatewayTransactionId: row.gatewayTransactionId,
    });
  }
}