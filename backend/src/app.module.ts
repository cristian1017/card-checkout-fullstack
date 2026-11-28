import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductOrmEntity } from './modules/products/infrastructure/persistence/product.orm-entity';
import { ProductsModule } from './modules/products/products.module';
import { DeliveriesModule } from './modules/deliveries/deliveries.module';
import { CustomersModule } from './modules/customers/customers.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<number>('DB_PORT', 5432)),
        username: config.get<string>('DB_USERNAME', 'user'),
        password: config.get<string>('DB_PASSWORD', 'pass'),
        database: config.get<string>('DB_NAME', 'db'),
        entities: [ProductOrmEntity],
        synchronize: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),
    ProductsModule,
    DeliveriesModule,
    CustomersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
