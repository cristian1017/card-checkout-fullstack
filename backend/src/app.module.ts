import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ProductOrmEntity } from './modules/products/infrastructure/persistence/product.orm-entity';
import { ProductsModule } from './modules/products/products.module';
import { DeliveriesModule } from './modules/deliveries/deliveries.module';
import { CustomersModule } from './modules/customers/customers.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { CustomerOrmEntity } from './modules/customers/infrastructure/persistence/customer.orm-entity';
import { DeliveryOrmEntity } from './modules/deliveries/infrastructure/persistence/delivery.orm-entity';
import { TransactionOrmEntity } from './modules/transactions/infrastructure/persistence/transaction.orm-entity';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

export const createTypeOrmOptions = (
  config: ConfigService,
): TypeOrmModuleOptions => {
  const isProduction = config.get<string>('NODE_ENV') === 'production';
  const useSsl = config.get<string>('DB_SSL') === 'true' || isProduction;
  const syncSchema = config.get<string>('DB_SYNC') === 'true' || !isProduction;

  return {
    type: 'postgres',
    host: config.get<string>('DB_HOST', 'localhost'),
    port: Number(config.get<number>('DB_PORT', 5432)),
    username: config.get<string>('DB_USERNAME', 'user'),
    password: config.get<string>('DB_PASSWORD', 'pass'),
    database: config.get<string>('DB_NAME', 'db'),
    entities: [
      ProductOrmEntity,
      CustomerOrmEntity,
      DeliveryOrmEntity,
      TransactionOrmEntity,
    ],
    synchronize: syncSchema,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  };
};

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: createTypeOrmOptions,
    }),
    ProductsModule,
    DeliveriesModule,
    CustomersModule,
    TransactionsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
