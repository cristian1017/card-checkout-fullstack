import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { Customer } from '../../domain/entities/customer.entity';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepositoryPort,
} from '../../domain/ports/customer.repository.port';
import { UpsertCustomerUseCase } from './upsert-customer.use-case';

describe('UpsertCustomerUseCase', () => {
  let useCase: UpsertCustomerUseCase;
  let repository: jest.Mocked<CustomerRepositoryPort>;

  const existing = new Customer({
    id: '550e8400-e29b-41d4-a716-446655440000',
    fullName: 'Old Name',
    email: 'john.doe@example.com',
    phone: '+1111111111',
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
        UpsertCustomerUseCase,
        { provide: CUSTOMER_REPOSITORY, useValue: repository },
      ],
    }).compile();

    useCase = module.get(UpsertCustomerUseCase);
  });

  it('creates a normalized customer when no customer exists', async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.save.mockImplementation(async (data) =>
      new Customer({ id: existing.id, ...data }),
    );

    const result = await useCase.execute({
      fullName: '  John Doe ',
      email: '  JOHN.DOE@EXAMPLE.COM ',
      phone: ' +1234567890 ',
    });

    expect(result.isOk()).toBe(true);
    expect(repository.findByEmail).toHaveBeenCalledWith('john.doe@example.com');
    expect(repository.save).toHaveBeenCalledWith({
      fullName: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
    });
  });

  it('updates and normalizes an existing customer', async () => {
    repository.findByEmail.mockResolvedValue(existing);
    repository.update.mockImplementation(async (customer) => customer);

    const result = await useCase.execute({
      fullName: ' John Doe ',
      email: ' JOHN.DOE@EXAMPLE.COM ',
      phone: ' +1234567890 ',
    });

    expect(result.isOk()).toBe(true);
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: existing.id,
        fullName: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
      }),
    );
  });

  it('maps entity validation errors to VALIDATION_ERROR', async () => {
    repository.findByEmail.mockResolvedValue(null);

    const result = await useCase.execute({
      fullName: ' ',
      email: 'john.doe@example.com',
      phone: '+1234567890',
    });

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Customer fullName is required',
    });
  });

  it('maps unknown repository failures to a validation message', async () => {
    repository.findByEmail.mockRejectedValue('database unavailable');

    const result = await useCase.execute({
      fullName: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
    });

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Datos de cliente inválidos',
    });
  });
});
