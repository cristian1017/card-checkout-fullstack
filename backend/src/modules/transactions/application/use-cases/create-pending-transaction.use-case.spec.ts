import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  TRANSACTION_REPOSITORY,
  TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';
import {
  CreatePendingTransactionUseCase,
  CreatePendingTransactionCommand,
} from './create-pending-transaction.use-case';

describe('CreatePendingTransactionUseCase', () => {
  let useCase: CreatePendingTransactionUseCase;
  let repository: jest.Mocked<TransactionRepositoryPort>;
  let configService: {
    get: jest.Mock<(key: string, defaultValue?: unknown) => unknown>;
  };

  const command: CreatePendingTransactionCommand = {
    productId: 'product-1',
    quantity: 2,
    customer: {
      fullName: 'Ana Pérez',
      email: 'ana@example.com',
      phone: '3001234567',
    },
    delivery: {
      address: 'Carrera 1',
      city: 'Medellín',
      department: 'Antioquia',
      postalCode: '050001',
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    repository = {
      findById: jest.fn(),
      createPendingCheckout: jest.fn(),
      settlePaymentAtomic: jest.fn(),
    };
    configService = {
      get: jest.fn<(key: string, defaultValue?: unknown) => unknown>(),
    };
    configService.get.mockImplementation(
      (key: string, defaultValue?: unknown) =>
        key === 'BASE_FEE_IN_CENTS'
          ? 200000
          : key === 'DELIVERY_FEE_IN_CENTS'
            ? 500000
            : defaultValue,
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreatePendingTransactionUseCase,
        { provide: TRANSACTION_REPOSITORY, useValue: repository },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    useCase = module.get(CreatePendingTransactionUseCase);
  });

  it('creates a pending checkout successfully', async () => {
    const transaction = new Transaction({
      id: 'tx-1',
      reference: 'CHK-TEST',
      productId: command.productId,
      customerId: 'customer-1',
      deliveryId: 'delivery-1',
      quantity: command.quantity,
      productAmountInCents: 500000,
      baseFeeInCents: 200000,
      deliveryFeeInCents: 500000,
      totalAmountInCents: 1200000,
      status: 'PENDING',
    });
    repository.createPendingCheckout.mockResolvedValue({
      ok: true,
      data: {
        transaction,
        deliveryId: 'delivery-1',
        customerId: 'customer-1',
      },
    });

    const result = await useCase.execute(command);

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toEqual({
      transactionId: 'tx-1',
      reference: 'CHK-TEST',
      status: 'PENDING',
      customerId: 'customer-1',
      deliveryId: 'delivery-1',
      amounts: {
        productAmountInCents: 500000,
        baseFeeInCents: 200000,
        deliveryFeeInCents: 500000,
        totalAmountInCents: 1200000,
      },
    });
  });

  it('returns NOT_FOUND for a missing product', async () => {
    repository.createPendingCheckout.mockResolvedValue({
      ok: false,
      reason: 'PRODUCT_NOT_FOUND',
    });

    const result = await useCase.execute(command);

    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'NOT_FOUND',
      message: 'Producto product-1 no encontrado',
    });
  });

  it('returns OUT_OF_STOCK for insufficient stock', async () => {
    repository.createPendingCheckout.mockResolvedValue({
      ok: false,
      reason: 'OUT_OF_STOCK',
    });

    const result = await useCase.execute(command);

    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'OUT_OF_STOCK',
      message: 'Stock insuficiente para la cantidad solicitada',
    });
  });

  it('maps repository failures to EXTERNAL_GATEWAY_ERROR', async () => {
    repository.createPendingCheckout.mockRejectedValue(
      new Error('database unavailable'),
    );

    const result = await useCase.execute(command);

    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'EXTERNAL_GATEWAY_ERROR',
      message: 'Error al crear la transacción pendiente',
    });
  });
});
