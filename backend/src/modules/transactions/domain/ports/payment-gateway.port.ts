import type { TransactionStatus } from '../entities/transaction.entity';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface ChargeCardInput {
  reference: string;
  amountInCents: number;
  currency: 'COP';
  customerEmail: string;
  cardToken: string;
  installments: number;
  acceptanceToken?: string;
}

export interface ChargeCardResult {
  status: Exclude<TransactionStatus, 'PENDING'>;
  gatewayTransactionId: string | null;
  cardBrand?: string | null;
  cardLastFour?: string | null;
  message?: string;
}

export interface PaymentGatewayPort {
  chargeWithCard(input: ChargeCardInput): Promise<ChargeCardResult>;
}