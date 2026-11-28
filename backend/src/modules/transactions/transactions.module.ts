import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersModule } from '../customers/customers.module';
import { CreatePendingTransactionUseCase } from './application/use-cases/create-pending-transaction.use-case';
import { GetTransactionByIdUseCase } from './application/use-cases/get-transaction-by-id.use-case';
import { PayTransactionUseCase } from './application/use-cases/pay-transaction.use-case';
import { PAYMENT_GATEWAY } from './domain/ports/payment-gateway.port';
import { TRANSACTION_REPOSITORY } from './domain/ports/transaction.repository.port';
import { SandboxCardGateway } from './infrastructure/gateways/sandbox-card.gateway';
import { TransactionsController } from './infrastructure/http/transactions.controller';
import { TransactionOrmEntity } from './infrastructure/persistence/transaction.orm-entity';
import { TypeOrmTransactionRepository } from './infrastructure/persistence/typeorm-transaction.repository';

@Module({
  imports: [TypeOrmModule.forFeature([TransactionOrmEntity]), CustomersModule],
  controllers: [TransactionsController],
  providers: [
    CreatePendingTransactionUseCase,
    PayTransactionUseCase,
    GetTransactionByIdUseCase,
    SandboxCardGateway,
    {
      provide: TRANSACTION_REPOSITORY,
      useClass: TypeOrmTransactionRepository,
    },
    {
      provide: PAYMENT_GATEWAY,
      useClass: SandboxCardGateway,
    },
  ],
  exports: [
    TRANSACTION_REPOSITORY,
    CreatePendingTransactionUseCase,
    PayTransactionUseCase,
    GetTransactionByIdUseCase,
  ],
})
export class TransactionsModule {}
