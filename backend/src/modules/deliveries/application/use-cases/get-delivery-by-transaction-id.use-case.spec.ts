import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { Delivery } from '../../domain/entities/delivery.entity';
import {
  DELIVERY_REPOSITORY,
  DeliveryRepositoryPort,
} from '../../domain/ports/delivery.repository.port';
import { GetDeliveryByTransactionIdUseCase } from './get-delivery-by-transaction-id.use-case';

describe('GetDeliveryByTransactionIdUseCase', () => {
  let useCase: GetDeliveryByTransactionIdUseCase;
  let repository: jest.Mocked<DeliveryRepositoryPort>;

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
    repository = {
      create: jest.fn(),
      findByTransactionId: jest.fn(),
      updateStatusByTransactionId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetDeliveryByTransactionIdUseCase,
        { provide: DELIVERY_REPOSITORY, useValue: repository },
      ],
    }).compile();

    useCase = module.get(GetDeliveryByTransactionIdUseCase);
  });

  it('returns the delivery associated with the transaction', async () => {
    repository.findByTransactionId.mockResolvedValue(delivery);

    const result = await useCase.execute(delivery.transactionId);

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toBe(delivery);
    expect(repository.findByTransactionId)
      .toHaveBeenCalledWith(delivery.transactionId);
  });

  it('returns NOT_FOUND when no delivery exists', async () => {
    repository.findByTransactionId.mockResolvedValue(null);

    const result = await useCase.execute(delivery.transactionId);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'NOT_FOUND',
      message: `Entrega para la transacción ${delivery.transactionId} no encontrada`,
    });
  });

  it('maps repository failures to EXTERNAL_GATEWAY_ERROR', async () => {
    repository.findByTransactionId.mockRejectedValue(
      new Error('database unavailable'),
    );

    const result = await useCase.execute(delivery.transactionId);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'EXTERNAL_GATEWAY_ERROR',
      message: 'Error al consultar la entrega asociada a la transacción',
    });
  });
});
