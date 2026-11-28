import { jest } from '@jest/globals';
import { Transaction, TransactionProps } from './transaction.entity';

describe('Transaction', () => {
  const validProps: TransactionProps = {
    id: 'tx-1',
    reference: '  CHK-TEST  ',
    productId: 'product-1',
    customerId: 'customer-1',
    deliveryId: 'delivery-1',
    quantity: 2,
    productAmountInCents: 500000,
    baseFeeInCents: 200000,
    deliveryFeeInCents: 500000,
    totalAmountInCents: 1200000,
    status: 'PENDING',
  };

  beforeEach(() => jest.clearAllMocks());

  it('creates and normalizes a transaction', () => {
    const transaction = new Transaction(validProps);

    expect(transaction.reference).toBe('CHK-TEST');
    expect(transaction.gatewayTransactionId).toBeNull();
  });

  it('preserves an existing gateway transaction id', () => {
    const transaction = new Transaction({
      ...validProps,
      gatewayTransactionId: 'gateway-1',
    });

    expect(transaction.gatewayTransactionId).toBe('gateway-1');
  });

  it('rejects a blank reference', () => {
    expect(() => new Transaction({ ...validProps, reference: '   ' }))
      .toThrow('Transaction reference is required');
  });

  it('rejects a quantity below one', () => {
    expect(() => new Transaction({ ...validProps, quantity: 0 }))
      .toThrow('Transaction quantity must be greater than zero');
  });

  it('rejects invalid amounts', () => {
    expect(() => new Transaction({
      ...validProps,
      productAmountInCents: 0,
    })).toThrow('Transaction amounts must be valid non-negative integers');

    expect(() => new Transaction({
      ...validProps,
      baseFeeInCents: -1,
    })).toThrow('Transaction amounts must be valid non-negative integers');

    expect(() => new Transaction({
      ...validProps,
      deliveryFeeInCents: -1,
    })).toThrow('Transaction amounts must be valid non-negative integers');

    expect(() => new Transaction({
      ...validProps,
      totalAmountInCents: 0,
    })).toThrow('Transaction amounts must be valid non-negative integers');
  });

  it('calculates transaction amounts', () => {
    expect(Transaction.calculateAmounts({
      unitPriceInCents: 250000,
      quantity: 3,
      baseFeeInCents: 200000,
      deliveryFeeInCents: 500000,
    })).toEqual({
      productAmountInCents: 750000,
      baseFeeInCents: 200000,
      deliveryFeeInCents: 500000,
      totalAmountInCents: 1450000,
    });
  });

  it('reports whether the transaction is pending', () => {
    expect(new Transaction(validProps).isPending()).toBe(true);
    expect(new Transaction({ ...validProps, status: 'APPROVED' }).isPending())
      .toBe(false);
  });
});
