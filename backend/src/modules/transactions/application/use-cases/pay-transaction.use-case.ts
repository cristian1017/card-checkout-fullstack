import { Inject, Injectable } from '@nestjs/common';
import { err, ok, ResultAsync } from 'neverthrow';
import {
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepositoryPort,
} from '../../../customers/domain/ports/customer.repository.port';
import type { TransactionStatus } from '../../domain/entities/transaction.entity';
import {
  PAYMENT_GATEWAY,
  type PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port';
import {
  TRANSACTION_REPOSITORY,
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

  execute(command: PayTransactionCommand): AppResultAsync<PayTransactionOutput> {
    return ResultAsync.fromPromise(
      this.transactionRepository.findById(command.transactionId),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar la transacción',
        ),
    ).andThen((tx) => {
      if (!tx) {
        return err(
          domainError(
            'NOT_FOUND',
            `Transacción ${command.transactionId} no encontrada`,
          ),
        );
      }
      if (!tx.isPending()) {
        return err(
          domainError(
            'CONFLICT',
            `La transacción ${tx.id} ya fue procesada con estado ${tx.status}`,
          ),
        );
      }

      return ResultAsync.fromPromise(
        this.customerRepository.findById(tx.customerId),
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
              `Cliente ${tx.customerId} asociado a la transacción no encontrado`,
            ),
          );
        }

        return ResultAsync.fromPromise(
          this.paymentGateway.chargeWithCard({
            reference: tx.reference,
            amountInCents: tx.totalAmountInCents,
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
        ).andThen((charge) =>
          ResultAsync.fromPromise(
            this.transactionRepository.settlePaymentAtomic({
              transactionId: tx.id,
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
              if (settleOutcome.reason === 'TRANSACTION_NOT_PENDING') {
                return err(
                  domainError(
                    'CONFLICT',
                    'La transacción ya cambió de estado durante el procesamiento',
                  ),
                );
              }
              if (settleOutcome.reason === 'INSUFFICIENT_STOCK_ON_SETTLEMENT') {
                return err(
                  domainError(
                    'OUT_OF_STOCK',
                    'El stock se agotó antes de confirmar la transacción',
                  ),
                );
              }
              return err(
                domainError(
                  'NOT_FOUND',
                  `Transacción ${tx.id} no encontrada al liquidar`,
                ),
              );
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
          }),
        );
      });
    });
  }
}