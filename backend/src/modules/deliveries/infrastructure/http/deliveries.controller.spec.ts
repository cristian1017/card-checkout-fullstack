import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { err, ok } from 'neverthrow';
import { domainError } from '../../../../shared/rop/rop.helper';
import { GetDeliveryByTransactionIdUseCase } from '../../application/use-cases/get-delivery-by-transaction-id.use-case';
import { Delivery } from '../../domain/entities/delivery.entity';
import { DeliveriesController } from './deliveries.controller';

describe('DeliveriesController', () => {
  let controller: DeliveriesController;
  let useCase: jest.Mocked<Pick<GetDeliveryByTransactionIdUseCase, 'execute'>>;

  const delivery = new Delivery({
    id: 'delivery-1',
    transactionId: '550e8400-e29b-41d4-a716-446655440000',
    customerId: 'customer-1',
    productId: 'product-1',
    address: 'Calle 123',
    city: 'Medellín',
    department: 'Antioquia',
    postalCode: '050001',
    status: 'ASSIGNED',
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    useCase = { execute: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DeliveriesController],
      providers: [
        {
          provide: GetDeliveryByTransactionIdUseCase,
          useValue: useCase,
        },
      ],
    }).compile();

    controller = module.get(DeliveriesController);
  });

  it('findByTransactionId returns a delivery on success', async () => {
    useCase.execute.mockResolvedValue(ok(delivery));

    await expect(
      controller.findByTransactionId(delivery.transactionId),
    ).resolves.toEqual({
      id: 'delivery-1',
      transactionId: '550e8400-e29b-41d4-a716-446655440000',
      customerId: 'customer-1',
      productId: 'product-1',
      address: 'Calle 123',
      city: 'Medellín',
      department: 'Antioquia',
      postalCode: '050001',
      status: 'ASSIGNED',
    });
  });

  it('throws HttpException for NOT_FOUND', async () => {
    useCase.execute.mockResolvedValue(
      err(
        domainError(
          'NOT_FOUND',
          `Entrega para la transacción ${delivery.transactionId} no encontrada`,
        ),
      ),
    );

    await expect(
      controller.findByTransactionId(delivery.transactionId),
    ).rejects.toMatchObject({
      response: {
        code: 'NOT_FOUND',
      },
      status: 404,
    });
  });

  it('throws HttpException for EXTERNAL_GATEWAY_ERROR', async () => {
    useCase.execute.mockResolvedValue(
      err(
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar la entrega asociada a la transacción',
        ),
      ),
    );

    await expect(
      controller.findByTransactionId(delivery.transactionId),
    ).rejects.toBeInstanceOf(HttpException);
  });
});
