import { Inject, Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import {
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import { Customer } from '../../domain/entities/customer.entity';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepositoryPort,
} from '../../domain/ports/customer.repository.port';

export interface UpsertCustomerInput {
  fullName: string;
  email: string;
  phone: string;
}

@Injectable()
export class UpsertCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customerRepository: CustomerRepositoryPort,
  ) {}

  execute(input: UpsertCustomerInput): AppResultAsync<Customer> {
    return ResultAsync.fromPromise(
      this.upsert(input),
      (error) =>
        domainError(
          'VALIDATION_ERROR',
          error instanceof Error ? error.message : 'Datos de cliente inválidos',
        ),
    );
  }

  private async upsert(input: UpsertCustomerInput): Promise<Customer> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.customerRepository.findByEmail(normalizedEmail);

    if (existing) {
      const updated = new Customer({
        id: existing.id,
        fullName: input.fullName,
        email: normalizedEmail,
        phone: input.phone,
      });
      return this.customerRepository.update(updated);
    }

    const candidate = new Customer({
      id: 'temp-id',
      fullName: input.fullName,
      email: normalizedEmail,
      phone: input.phone,
    });

    return this.customerRepository.save({
      fullName: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone,
    });
  }
}