import { Inject, Injectable } from '@nestjs/common';
import { err, ok, ResultAsync } from 'neverthrow';
import {
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import type { Transaction } from '../../domain/entities/transaction.entity';
import {
  TRANSACTION_REPOSITORY,
  type TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';

@Injectable()
export class GetTransactionByIdUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY)
    private readonly transactionRepository: TransactionRepositoryPort,
  ) {}

  execute(id: string): AppResultAsync<Transaction> {
    return ResultAsync.fromPromise(
      this.transactionRepository.findById(id),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar la transacción',
        ),
    ).andThen((tx) => {
      if (!tx) {
        return err(
          domainError('NOT_FOUND', `Transacción ${id} no encontrada`),
        );
      }
      return ok(tx);
    });
  }
}