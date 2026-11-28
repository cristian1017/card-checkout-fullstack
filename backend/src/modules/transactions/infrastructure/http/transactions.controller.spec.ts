import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { err, ok } from 'neverthrow';
import { domainError } from '../../../../shared/rop/rop.helper';
import { CreatePendingTransactionUseCase } from '../../application/use-cases/create-pending-transaction.use-case';
import { GetTransactionByIdUseCase } from '../../application/use-cases/get-transaction-by-id.use-case';
import { PayTransactionUseCase } from '../../application/use-cases/pay-transaction.use-case';
import { TransactionsController } from './transactions.controller';

describe('TransactionsController', () => {
  let controller: TransactionsController;
  let createUseCase: jest.Mocked<Pick<CreatePendingTransactionUseCase, 'execute'>>;
  let payUseCase: jest.Mocked<Pick<PayTransactionUseCase, 'execute'>>;
  let getUseCase: jest.Mocked<Pick<GetTransactionByIdUseCase, 'execute'>>;

  beforeEach(async () => {
    jest.clearAllMocks();
    createUseCase = { execute: jest.fn() };
    payUseCase = { execute: jest.fn() };
    getUseCase = { execute: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [
        { provide: CreatePendingTransactionUseCase, useValue: createUseCase },
        { provide: PayTransactionUseCase, useValue: payUseCase },
        { provide: GetTransactionByIdUseCase, useValue: getUseCase },
      ],
    }).compile();
    controller = module.get(TransactionsController);
  });

  it('create returns the use case result', async () => {
    const value = {
      transactionId: 'tx-1',
      reference: 'CHK-TEST',
      status: 'PENDING' as const,
      customerId: 'customer-1',
      deliveryId: 'delivery-1',
      amounts: {
        productAmountInCents: 250000,
        baseFeeInCents: 200000,
        deliveryFeeInCents: 500000,
        totalAmountInCents: 950000,
      },
    };
    createUseCase.execute.mockResolvedValue(ok(value));

    await expect(controller.create({
      productId: 'product-1',
      quantity: 1,
      customer: { fullName: 'Ana', email: 'ana@example.com', phone: '300' },
      delivery: { address: 'Calle', city: 'Medellín', department: 'Antioquia' },
    })).resolves.toBe(value);
  });

  it('create throws mapped HttpException', async () => {
    createUseCase.execute.mockResolvedValue(
      err(domainError('OUT_OF_STOCK', 'Stock insuficiente')),
    );
    await expect(controller.create({
      productId: 'product-1',
      quantity: 2,
      customer: { fullName: 'Ana', email: 'ana@example.com', phone: '300' },
      delivery: { address: 'Calle', city: 'Medellín', department: 'Antioquia' },
    })).rejects.toBeInstanceOf(HttpException);
  });

  it('pay maps the dto and returns success', async () => {
    const value = {
      transactionId: 'tx-1',
      reference: 'CHK-TEST',
      status: 'APPROVED' as const,
      gatewayTransactionId: 'gateway-1',
      deliveryStatus: 'ASSIGNED' as const,
      updatedStock: 9,
      cardBrand: 'visa',
      cardLastFour: '4242',
    };
    payUseCase.execute.mockResolvedValue(ok(value));

    await expect(controller.pay('550e8400-e29b-41d4-a716-446655440000', {
      cardToken: 'tok-1',
      installments: 3,
      acceptanceToken: 'acceptance-1',
    })).resolves.toBe(value);
    expect(payUseCase.execute).toHaveBeenCalledWith({
      transactionId: '550e8400-e29b-41d4-a716-446655440000',
      cardToken: 'tok-1',
      installments: 3,
      acceptanceToken: 'acceptance-1',
    });
  });

  it('pay throws mapped HttpException', async () => {
    payUseCase.execute.mockResolvedValue(
      err(domainError('CONFLICT', 'Transacción ya procesada')),
    );
    await expect(controller.pay('550e8400-e29b-41d4-a716-446655440000', {
      cardToken: 'tok-1',
      installments: 1,
    })).rejects.toBeInstanceOf(HttpException);
  });

  it('findOne returns success', async () => {
    const value = { id: 'tx-1', status: 'PENDING' };
    getUseCase.execute.mockResolvedValue(ok(value as never));
    await expect(controller.findOne('tx-1')).resolves.toBe(value);
  });

  it('findOne throws NOT_FOUND HttpException', async () => {
    getUseCase.execute.mockResolvedValue(
      err(domainError('NOT_FOUND', 'Transacción no encontrada')),
    );
    await expect(controller.findOne('tx-1')).rejects.toMatchObject({
      status: 404,
    });
  });
});
