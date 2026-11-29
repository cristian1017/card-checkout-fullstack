import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { Customer } from '../../../customers/domain/entities/customer.entity';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepositoryPort,
} from '../../../customers/domain/ports/customer.repository.port';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  PAYMENT_GATEWAY,
  PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port';
import {
  TRANSACTION_REPOSITORY,
  TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';
import { PayTransactionUseCase } from './pay-transaction.use-case';

describe('PayTransactionUseCase', () => {
  let useCase: PayTransactionUseCase;
  let transactionRepository: jest.Mocked<TransactionRepositoryPort>;
  let customerRepository: jest.Mocked<CustomerRepositoryPort>;
  let paymentGateway: jest.Mocked<PaymentGatewayPort>;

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
  const customer = new Customer({
    id: 'customer-1',
    fullName: 'Ana Pérez',
    email: 'ana@example.com',
    phone: '3001234567',
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    transactionRepository = {
      findById: jest.fn(),
      createPendingCheckout: jest.fn(),
      settlePaymentAtomic: jest.fn(),
    };
    customerRepository = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };
    paymentGateway = { chargeWithCard: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayTransactionUseCase,
        { provide: TRANSACTION_REPOSITORY, useValue: transactionRepository },
        { provide: CUSTOMER_REPOSITORY, useValue: customerRepository },
        { provide: PAYMENT_GATEWAY, useValue: paymentGateway },
      ],
    }).compile();
    useCase = module.get(PayTransactionUseCase);
  });

  it('processes an approved payment successfully', async () => {
    transactionRepository.findById.mockResolvedValue(transaction);
    customerRepository.findById.mockResolvedValue(customer);
    paymentGateway.chargeWithCard.mockResolvedValue({
      status: 'APPROVED',
      gatewayTransactionId: 'gateway-1',
      cardBrand: 'visa',
      cardLastFour: '4242',
    });
    transactionRepository.settlePaymentAtomic.mockResolvedValue({
      ok: true,
      data: {
        transaction: new Transaction({
          ...transaction,
          status: 'APPROVED',
          gatewayTransactionId: 'gateway-1',
        }),
        deliveryStatus: 'ASSIGNED',
        updatedStock: 9,
      },
    });

    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 3,
    });

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toEqual({
      transactionId: 'tx-1',
      reference: 'CHK-TEST',
      status: 'APPROVED',
      gatewayTransactionId: 'gateway-1',
      deliveryStatus: 'ASSIGNED',
      updatedStock: 9,
      cardBrand: 'visa',
      cardLastFour: '4242',
    });
  });

  it('returns NOT_FOUND for a missing transaction', async () => {
    transactionRepository.findById.mockResolvedValue(null);
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().code).toBe('NOT_FOUND');
  });

  it('returns CONFLICT for an already processed transaction', async () => {
    transactionRepository.findById.mockResolvedValue(
      new Transaction({ ...transaction, status: 'APPROVED' }),
    );
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().code).toBe('CONFLICT');
  });

  it('maps transaction lookup failures', async () => {
    transactionRepository.findById.mockRejectedValue(new Error('db'));
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().message).toBe(
      'Error al consultar la transacción',
    );
  });

  it('returns NOT_FOUND for a missing customer', async () => {
    transactionRepository.findById.mockResolvedValue(transaction);
    customerRepository.findById.mockResolvedValue(null);
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().code).toBe('NOT_FOUND');
  });

  it('maps customer lookup failures', async () => {
    transactionRepository.findById.mockResolvedValue(transaction);
    customerRepository.findById.mockRejectedValue(new Error('db'));
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().message).toBe(
      'Error al obtener los datos del cliente para el pago',
    );
  });

  it('maps gateway failures', async () => {
    transactionRepository.findById.mockResolvedValue(transaction);
    customerRepository.findById.mockResolvedValue(customer);
    paymentGateway.chargeWithCard.mockRejectedValue(new Error('gateway'));
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().message).toBe(
      'Error al comunicarse con la pasarela de pago',
    );
  });

  it('maps settlement repository failures', async () => {
    transactionRepository.findById.mockResolvedValue(transaction);
    customerRepository.findById.mockResolvedValue(customer);
    paymentGateway.chargeWithCard.mockResolvedValue({
      status: 'DECLINED',
      gatewayTransactionId: 'gateway-1',
    });
    transactionRepository.settlePaymentAtomic.mockRejectedValue(
      new Error('db'),
    );
    const result = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(result._unsafeUnwrapErr().message).toBe(
      'Error al registrar el resultado de la transacción en base de datos',
    );
  });

  it('maps each settle outcome reason', async () => {
    transactionRepository.findById.mockResolvedValue(transaction);
    customerRepository.findById.mockResolvedValue(customer);
    paymentGateway.chargeWithCard.mockResolvedValue({
      status: 'DECLINED',
      gatewayTransactionId: 'gateway-1',
    });

    transactionRepository.settlePaymentAtomic.mockResolvedValue({
      ok: false,
      reason: 'TRANSACTION_NOT_PENDING',
    });
    const alreadySettledResult = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(alreadySettledResult._unsafeUnwrapErr().code).toBe('CONFLICT');

    transactionRepository.settlePaymentAtomic.mockResolvedValue({
      ok: false,
      reason: 'INSUFFICIENT_STOCK_ON_SETTLEMENT',
    });
    const insufficientStockResult = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(insufficientStockResult._unsafeUnwrapErr().code).toBe(
      'OUT_OF_STOCK',
    );

    transactionRepository.settlePaymentAtomic.mockResolvedValue({
      ok: false,
      reason: 'TRANSACTION_NOT_FOUND',
    });
    const transactionNotFoundResult = await useCase.execute({
      transactionId: 'tx-1',
      cardToken: 'tok-1',
      installments: 1,
    });
    expect(transactionNotFoundResult._unsafeUnwrapErr().code).toBe('NOT_FOUND');
  });
});
