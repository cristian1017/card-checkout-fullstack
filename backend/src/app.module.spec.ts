import { jest } from '@jest/globals';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { AppModule, createTypeOrmOptions } from './app.module';
import { ProductOrmEntity } from './modules/products/infrastructure/persistence/product.orm-entity';
import { CustomerOrmEntity } from './modules/customers/infrastructure/persistence/customer.orm-entity';
import { DeliveryOrmEntity } from './modules/deliveries/infrastructure/persistence/delivery.orm-entity';
import { TransactionOrmEntity } from './modules/transactions/infrastructure/persistence/transaction.orm-entity';
import { ProductsModule } from './modules/products/products.module';
import { CustomersModule } from './modules/customers/customers.module';
import { DeliveriesModule } from './modules/deliveries/deliveries.module';
import { TransactionsModule } from './modules/transactions/transactions.module';

describe('AppModule', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exports the app module class', () => {
    expect(AppModule).toBeDefined();
  });

  it('registers the feature modules and configuration imports', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      AppModule,
    ) as unknown[];

    expect(imports).toContain(ProductsModule);
    expect(imports).toContain(CustomersModule);
    expect(imports).toContain(DeliveriesModule);
    expect(imports).toContain(TransactionsModule);
  });

  it('configures TypeORM entities and database settings', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      AppModule,
    ) as unknown[];
    const values: Record<string, unknown> = {
      DB_HOST: 'database-host',
      DB_PORT: 5433,
      DB_USERNAME: 'postgres',
      DB_PASSWORD: 'secret',
      DB_NAME: 'checkout',
      NODE_ENV: 'development',
    };
    const config = {
      get: jest.fn((key: string, defaultValue?: unknown) =>
        values[key] ?? defaultValue,
      ),
    } as unknown as ConfigService;
    const options = createTypeOrmOptions(config);

    expect(options).toMatchObject({
      type: 'postgres',
      host: 'database-host',
      port: 5433,
      username: 'postgres',
      password: 'secret',
      database: 'checkout',
      synchronize: true,
    });
    expect(options.entities).toEqual([
      ProductOrmEntity,
      CustomerOrmEntity,
      DeliveryOrmEntity,
      TransactionOrmEntity,
    ]);
  });

  it('uses TypeORM default database settings and disables synchronize in production', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      AppModule,
    ) as unknown[];
    const config = {
      get: jest.fn((key: string, defaultValue?: unknown) =>
        key === 'NODE_ENV' ? 'production' : defaultValue,
      ),
    } as unknown as ConfigService;
    expect(createTypeOrmOptions(config)).toMatchObject({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'user',
      password: 'pass',
      database: 'db',
      synchronize: false,
    });
  });
});
