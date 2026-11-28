import { Inject, Injectable } from '@nestjs/common';
import { err, ok, ResultAsync } from 'neverthrow';
import {
  type AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import type { Delivery } from '../../domain/entities/delivery.entity';
import {
  DELIVERY_REPOSITORY,
  type DeliveryRepositoryPort,
} from '../../domain/ports/delivery.repository.port';

@Injectable()
export class GetDeliveryByTransactionIdUseCase {
  constructor(
    @Inject(DELIVERY_REPOSITORY)
    private readonly deliveryRepository: DeliveryRepositoryPort,
  ) {}

  execute(transactionId: string): AppResultAsync<Delivery> {
    return ResultAsync.fromPromise(
      this.deliveryRepository.findByTransactionId(transactionId),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar la entrega asociada a la transacción',
        ),
    ).andThen((delivery) => {
      if (!delivery) {
        return err(
          domainError(
            'NOT_FOUND',
            `Entrega para la transacción ${transactionId} no encontrada`,
          ),
        );
      }
      return ok(delivery);
    });
  }
}