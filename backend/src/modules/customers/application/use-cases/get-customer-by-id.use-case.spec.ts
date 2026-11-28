import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { Customer } from '../../domain/entities/customer.entity';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepositoryPort,
} from '../../domain/ports/customer.repository.port';
import { GetCustomerByIdUseCase } from './get-customer-by-id.use-case';

describe('GetCustomerByIdUseCase', () => {
  let useCase: GetCustomerByIdUseCase;
  let repository: jest.Mocked<CustomerRepositoryPort>;

  const customer = new Customer({
    id: '550e8400-e29b-41d4-a716-446655440000',
    fullName: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    repository = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetCustomerByIdUseCase,
        { provide: CUSTOMER_REPOSITORY, useValue: repository },
      ],
    }).compile();

    useCase = module.get(GetCustomerByIdUseCase);
  });

  it('returns a customer by id', async () => {
    repository.findById.mockResolvedValue(customer);

    const result = await useCase.execute(customer.id);

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toBe(customer);
    expect(repository.findById).toHaveBeenCalledWith(customer.id);
  });

  it('returns NOT_FOUND when the customer does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    const result = await useCase.execute(customer.id);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'NOT_FOUND',
      message: `Cliente ${customer.id} no encontrado`,
    });
  });

  it('maps repository failures to EXTERNAL_GATEWAY_ERROR', async () => {
    repository.findById.mockRejectedValue(new Error('database unavailable'));

    const result = await useCase.execute(customer.id);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'EXTERNAL_GATEWAY_ERROR',
      message: 'Error al consultar el cliente',
    });
  });
});
