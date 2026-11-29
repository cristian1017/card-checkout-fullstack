import { Inject, Injectable } from '@nestjs/common';
import { err, ok, ResultAsync } from 'neverthrow';
import {
  type AppResult,
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import type { Customer } from '../../../customers/domain/entities/customer.entity';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepositoryPort,
} from '../../../customers/domain/ports/customer.repository.port';
import type {
  Transaction,
  TransactionStatus,
} from '../../domain/entities/transaction.entity';
import {
  PAYMENT_GATEWAY,
  type ChargeCardResult,
  type PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port';
import {
  TRANSACTION_REPOSITORY,
  type SettlePaymentAtomicOutcome,
  type TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';

export interface PayTransactionCommand {
  transactionId: string;
  cardToken: string;
  installments: number;
  acceptanceToken?: string;
}

export interface PayTransactionOutput {
  transactionId: string;
  reference: string;
  status: Exclude<TransactionStatus, 'PENDING'>;
  gatewayTransactionId: string | null;
  deliveryStatus: 'ASSIGNED' | 'CANCELLED';
  updatedStock: number | null;
  cardBrand: string | null;
  cardLastFour: string | null;
}

@Injectable()
export class PayTransactionUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY)
    private readonly transactionRepository: TransactionRepositoryPort,
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customerRepository: CustomerRepositoryPort,
    @Inject(PAYMENT_GATEWAY)
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  execute(
    command: PayTransactionCommand,
  ): AppResultAsync<PayTransactionOutput> {
    return this.findPendingTransaction(command.transactionId).andThen(
      (transaction) => this.processPayment(transaction, command),
    );
  }

  private findPendingTransaction(
    transactionId: string,
  ): AppResultAsync<Transaction> {
    return ResultAsync.fromPromise(
      this.transactionRepository.findById(transactionId),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar la transacción',
        ),
    ).andThen((transaction) => {
      if (!transaction) {
        return err(
          domainError(
            'NOT_FOUND',
            `Transacción ${transactionId} no encontrada`,
          ),
        );
      }
      if (!transaction.isPending()) {
        return err(
          domainError(
            'CONFLICT',
            `La transacción ${transaction.id} ya fue procesada con estado ${transaction.status}`,
          ),
        );
      }

      return ok(transaction);
    });
  }

  private processPayment(
    transaction: Transaction,
    command: PayTransactionCommand,
  ): AppResultAsync<PayTransactionOutput> {
    return ResultAsync.fromPromise(
      this.customerRepository.findById(transaction.customerId),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al obtener los datos del cliente para el pago',
        ),
    ).andThen((customer) => {
      if (!customer) {
        return err(
          domainError(
            'NOT_FOUND',
            `Cliente ${transaction.customerId} asociado a la transacción no encontrado`,
          ),
        );
      }

      return this.chargeAndSettle(transaction, customer, command);
    });
  }

  private chargeAndSettle(
    transaction: Transaction,
    customer: Customer,
    command: PayTransactionCommand,
  ): AppResultAsync<PayTransactionOutput> {
    return ResultAsync.fromPromise(
      this.paymentGateway.chargeWithCard({
        reference: transaction.reference,
        amountInCents: transaction.totalAmountInCents,
        currency: 'COP',
        customerEmail: customer.email,
        cardToken: command.cardToken,
        installments: command.installments,
        acceptanceToken: command.acceptanceToken,
      }),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al comunicarse con la pasarela de pago',
        ),
    ).andThen((charge) => this.settlePayment(transaction, charge));
  }

  private settlePayment(
    transaction: Transaction,
    charge: ChargeCardResult,
  ): AppResultAsync<PayTransactionOutput> {
    return ResultAsync.fromPromise(
      this.transactionRepository.settlePaymentAtomic({
        transactionId: transaction.id,
        status: charge.status,
        gatewayTransactionId: charge.gatewayTransactionId,
      }),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al registrar el resultado de la transacción en base de datos',
        ),
    ).andThen((settleOutcome) => {
      if (!settleOutcome.ok) {
        return this.mapSettlementFailure(transaction.id, settleOutcome);
      }

      const settled = settleOutcome.data;
      return ok({
        transactionId: settled.transaction.id,
        reference: settled.transaction.reference,
        status: charge.status,
        gatewayTransactionId: settled.transaction.gatewayTransactionId,
        deliveryStatus: settled.deliveryStatus,
        updatedStock: settled.updatedStock,
        cardBrand: charge.cardBrand ?? null,
        cardLastFour: charge.cardLastFour ?? null,
      });
    });
  }

  private mapSettlementFailure(
    transactionId: string,
    outcome: Extract<SettlePaymentAtomicOutcome, { ok: false }>,
  ): AppResult<PayTransactionOutput> {
    switch (outcome.reason) {
      case 'TRANSACTION_NOT_PENDING':
        return err(
          domainError(
            'CONFLICT',
            'La transacción ya cambió de estado durante el procesamiento',
          ),
        );
      case 'INSUFFICIENT_STOCK_ON_SETTLEMENT':
        return err(
          domainError(
            'OUT_OF_STOCK',
            'El stock se agotó antes de confirmar la transacción',
          ),
        );
      case 'TRANSACTION_NOT_FOUND':
        return err(
          domainError(
            'NOT_FOUND',
            `Transacción ${transactionId} no encontrada al liquidar`,
          ),
        );
    }
  }
}
