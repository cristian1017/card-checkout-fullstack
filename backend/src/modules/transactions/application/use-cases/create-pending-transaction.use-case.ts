import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { err, ok, ResultAsync } from 'neverthrow';
import { randomUUID } from 'node:crypto';
import {
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import {
  TRANSACTION_REPOSITORY,
  type TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';

export interface CreatePendingTransactionCommand {
  productId: string;
  quantity: number;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  delivery: {
    address: string;
    city: string;
    department: string;
    postalCode?: string | null;
  };
}

export interface CreatePendingTransactionOutput {
  transactionId: string;
  reference: string;
  status: 'PENDING';
  customerId: string;
  deliveryId: string;
  amounts: {
    productAmountInCents: number;
    baseFeeInCents: number;
    deliveryFeeInCents: number;
    totalAmountInCents: number;
  };
}

@Injectable()
export class CreatePendingTransactionUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY)
    private readonly transactionRepository: TransactionRepositoryPort,
    private readonly configService: ConfigService,
  ) {}

  execute(
    command: CreatePendingTransactionCommand,
  ): AppResultAsync<CreatePendingTransactionOutput> {
    const baseFeeInCents = Number(
      this.configService.get<number>('BASE_FEE_IN_CENTS', 200000),
    );
    const deliveryFeeInCents = Number(
      this.configService.get<number>('DELIVERY_FEE_IN_CENTS', 500000),
    );
    const reference = `CHK-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    return ResultAsync.fromPromise(
      this.transactionRepository.createPendingCheckout({
        reference,
        productId: command.productId,
        quantity: command.quantity,
        baseFeeInCents,
        deliveryFeeInCents,
        customer: command.customer,
        delivery: command.delivery,
      }),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al crear la transacción pendiente',
        ),
    ).andThen((outcome) => {
      if (!outcome.ok) {
        if (outcome.reason === 'PRODUCT_NOT_FOUND') {
          return err(
            domainError('NOT_FOUND', `Producto ${command.productId} no encontrado`),
          );
        }
        return err(
          domainError(
            'OUT_OF_STOCK',
            'Stock insuficiente para la cantidad solicitada',
          ),
        );
      }

      const tx = outcome.data.transaction;
      return ok({
        transactionId: tx.id,
        reference: tx.reference,
        status: 'PENDING' as const,
        customerId: outcome.data.customerId,
        deliveryId: outcome.data.deliveryId,
        amounts: {
          productAmountInCents: tx.productAmountInCents,
          baseFeeInCents: tx.baseFeeInCents,
          deliveryFeeInCents: tx.deliveryFeeInCents,
          totalAmountInCents: tx.totalAmountInCents,
        },
      });
    });
  }
}