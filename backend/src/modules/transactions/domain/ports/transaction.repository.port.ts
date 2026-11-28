import type {
  Transaction,
  TransactionStatus,
} from '../entities/transaction.entity';

export const TRANSACTION_REPOSITORY = Symbol('TRANSACTION_REPOSITORY');

export interface CreatePendingCheckoutInput {
  reference: string;
  productId: string;
  quantity: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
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

export interface CreatePendingCheckoutResult {
  transaction: Transaction;
  deliveryId: string;
  customerId: string;
}

export type CreatePendingCheckoutOutcome =
  | { ok: true; data: CreatePendingCheckoutResult }
  | { ok: false; reason: 'PRODUCT_NOT_FOUND' | 'OUT_OF_STOCK' };

export interface SettlePaymentAtomicInput {
  transactionId: string;
  status: Exclude<TransactionStatus, 'PENDING'>;
  gatewayTransactionId: string | null;
}

export interface SettlePaymentAtomicResult {
  transaction: Transaction;
  deliveryStatus: 'ASSIGNED' | 'CANCELLED';
  updatedStock: number | null;
}

export type SettlePaymentAtomicOutcome =
  | { ok: true; data: SettlePaymentAtomicResult }
  | {
      ok: false;
      reason:
        | 'TRANSACTION_NOT_FOUND'
        | 'TRANSACTION_NOT_PENDING'
        | 'INSUFFICIENT_STOCK_ON_SETTLEMENT';
    };

export interface TransactionRepositoryPort {
  findById(id: string): Promise<Transaction | null>;
  createPendingCheckout(
    input: CreatePendingCheckoutInput,
  ): Promise<CreatePendingCheckoutOutcome>;
  settlePaymentAtomic(
    input: SettlePaymentAtomicInput,
  ): Promise<SettlePaymentAtomicOutcome>;
}