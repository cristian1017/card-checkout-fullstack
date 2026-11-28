import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  TRANSACTION_REPOSITORY,
  TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';
import { GetTransactionByIdUseCase } from './get-transaction-by-id.use-case';

describe('GetTransactionByIdUseCase', () => {
  let useCase: GetTransactionByIdUseCase;
  let repository: jest.Mocked<TransactionRepositoryPort>;

  beforeEach(async () => {
    jest.clearAllMocks();
    repository = {
      findById: jest.fn(),
      createPendingCheckout: jest.fn(),
      settlePaymentAtomic: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetTransactionByIdUseCase,
        { provide: TRANSACTION_REPOSITORY, useValue: repository },
      ],
    }).compile();
    useCase = module.get(GetTransactionByIdUseCase);
  });

  it('returns a transaction', async () => {
    const transaction = new Transaction({
      id: 'tx-1',
      reference: 'CHK-TEST',
      productId: 'product-1',
      customerId: 'customer-1',
      deliveryId: 'delivery-1',
      quantity: 1,
      productAmountInCents: 250000,
      baseFeeInCents: 200000,
      deliveryFeeInCents: 500000,
      totalAmountInCents: 950000,
      status: 'PENDING',
    });
    repository.findById.mockResolvedValue(transaction);

    const result = await useCase.execute('tx-1');

    expect(result._unsafeUnwrap()).toBe(transaction);
  });

  it('returns NOT_FOUND', async () => {
    repository.findById.mockResolvedValue(null);

    const result = await useCase.execute('tx-1');

    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'NOT_FOUND',
      message: 'Transacción tx-1 no encontrada',
    });
  });

  it('maps repository failures', async () => {
    repository.findById.mockRejectedValue(new Error('database unavailable'));

    const result = await useCase.execute('tx-1');

    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'EXTERNAL_GATEWAY_ERROR',
      message: 'Error al consultar la transacción',
    });
  });
});
