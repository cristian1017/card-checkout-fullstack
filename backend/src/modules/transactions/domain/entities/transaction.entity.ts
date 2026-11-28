export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';

export interface TransactionAmounts {
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalAmountInCents: number;
}

export interface TransactionProps {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  deliveryId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalAmountInCents: number;
  status: TransactionStatus;
  gatewayTransactionId?: string | null;
}

export class Transaction {
  readonly id: string;
  readonly reference: string;
  readonly productId: string;
  readonly customerId: string;
  readonly deliveryId: string;
  readonly quantity: number;
  readonly productAmountInCents: number;
  readonly baseFeeInCents: number;
  readonly deliveryFeeInCents: number;
  readonly totalAmountInCents: number;
  readonly status: TransactionStatus;
  readonly gatewayTransactionId: string | null;

  constructor(props: TransactionProps) {
    if (!props.reference.trim()) {
      throw new Error('Transaction reference is required');
    }
    if (props.quantity <= 0) {
      throw new Error('Transaction quantity must be greater than zero');
    }
    if (
      props.productAmountInCents <= 0 ||
      props.baseFeeInCents < 0 ||
      props.deliveryFeeInCents < 0 ||
      props.totalAmountInCents <= 0
    ) {
      throw new Error('Transaction amounts must be valid non-negative integers');
    }

    this.id = props.id;
    this.reference = props.reference.trim();
    this.productId = props.productId;
    this.customerId = props.customerId;
    this.deliveryId = props.deliveryId;
    this.quantity = props.quantity;
    this.productAmountInCents = props.productAmountInCents;
    this.baseFeeInCents = props.baseFeeInCents;
    this.deliveryFeeInCents = props.deliveryFeeInCents;
    this.totalAmountInCents = props.totalAmountInCents;
    this.status = props.status;
    this.gatewayTransactionId = props.gatewayTransactionId ?? null;
  }

  static calculateAmounts(params: {
    unitPriceInCents: number;
    quantity: number;
    baseFeeInCents: number;
    deliveryFeeInCents: number;
  }): TransactionAmounts {
    const productAmountInCents = params.unitPriceInCents * params.quantity;
    const totalAmountInCents =
      productAmountInCents + params.baseFeeInCents + params.deliveryFeeInCents;

    return {
      productAmountInCents,
      baseFeeInCents: params.baseFeeInCents,
      deliveryFeeInCents: params.deliveryFeeInCents,
      totalAmountInCents,
    };
  }

  isPending(): boolean {
    return this.status === 'PENDING';
  }
}