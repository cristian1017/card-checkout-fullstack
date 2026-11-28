import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GetDeliveryByTransactionIdUseCase } from './application/use-cases/get-delivery-by-transaction-id.use-case';
import { DELIVERY_REPOSITORY } from './domain/ports/delivery.repository.port';
import { DeliveriesController } from './infrastructure/http/deliveries.controller';
import { DeliveryOrmEntity } from './infrastructure/persistence/delivery.orm-entity';
import { TypeOrmDeliveryRepository } from './infrastructure/persistence/typeorm-delivery.repository';

@Module({
  imports: [TypeOrmModule.forFeature([DeliveryOrmEntity])],
  controllers: [DeliveriesController],
  providers: [
    GetDeliveryByTransactionIdUseCase,
    {
      provide: DELIVERY_REPOSITORY,
      useClass: TypeOrmDeliveryRepository,
    },
  ],
  exports: [DELIVERY_REPOSITORY, GetDeliveryByTransactionIdUseCase],
})
export class DeliveriesModule {}