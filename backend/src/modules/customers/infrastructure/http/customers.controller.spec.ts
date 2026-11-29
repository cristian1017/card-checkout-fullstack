import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { err, ok } from 'neverthrow';
import { domainError } from '../../../../shared/rop/rop.helper';
import { GetCustomerByIdUseCase } from '../../application/use-cases/get-customer-by-id.use-case';
import { Customer } from '../../domain/entities/customer.entity';
import { CustomersController } from './customers.controller';

describe('CustomersController', () => {
  let controller: CustomersController;
  let getCustomerByIdUseCase: jest.Mocked<
    Pick<GetCustomerByIdUseCase, 'execute'>
  >;

  const customer = new Customer({
    id: '550e8400-e29b-41d4-a716-446655440000',
    fullName: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    getCustomerByIdUseCase = { execute: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [
        {
          provide: GetCustomerByIdUseCase,
          useValue: getCustomerByIdUseCase,
        },
      ],
    }).compile();

    controller = module.get(CustomersController);
  });

  it('findOne returns a customer on success', async () => {
    getCustomerByIdUseCase.execute.mockResolvedValue(ok(customer));

    await expect(controller.findOne(customer.id)).resolves.toEqual({
      id: '550e8400-e29b-41d4-a716-446655440000',
      fullName: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
    });
  });

  it('findOne throws HttpException for NOT_FOUND', async () => {
    getCustomerByIdUseCase.execute.mockResolvedValue(
      err(domainError('NOT_FOUND', `Cliente ${customer.id} no encontrado`)),
    );

    await expect(controller.findOne(customer.id)).rejects.toMatchObject({
      response: {
        code: 'NOT_FOUND',
        message: `Cliente ${customer.id} no encontrado`,
      },
      status: 404,
    });
  });

  it('findOne throws HttpException for EXTERNAL_GATEWAY_ERROR', async () => {
    getCustomerByIdUseCase.execute.mockResolvedValue(
      err(
        domainError('EXTERNAL_GATEWAY_ERROR', 'Error al consultar el cliente'),
      ),
    );

    await expect(controller.findOne(customer.id)).rejects.toBeInstanceOf(
      HttpException,
    );
  });
});
