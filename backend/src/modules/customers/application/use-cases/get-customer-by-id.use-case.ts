import { Inject, Injectable } from '@nestjs/common';
import { err, ok, ResultAsync } from 'neverthrow';
import {
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import type { Customer } from '../../domain/entities/customer.entity';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepositoryPort,
} from '../../domain/ports/customer.repository.port';

@Injectable()
export class GetCustomerByIdUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customerRepository: CustomerRepositoryPort,
  ) {}

  execute(id: string): AppResultAsync<Customer> {
    return ResultAsync.fromPromise(
      this.customerRepository.findById(id),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar el cliente',
        ),
    ).andThen((customer) => {
      if (!customer) {
        return err(domainError('NOT_FOUND', `Cliente ${id} no encontrado`));
      }
      return ok(customer);
    });
  }
}