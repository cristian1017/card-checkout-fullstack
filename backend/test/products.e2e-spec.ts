import type { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { ok } from 'neverthrow';
import { GetProductByIdUseCase } from '../src/modules/products/application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '../src/modules/products/application/use-cases/get-products.use-case';
import { Product } from '../src/modules/products/domain/entities/product.entity';
import { ProductsController } from '../src/modules/products/infrastructure/http/products.controller';

describe('ProductsController (e2e)', () => {
  let app: INestApplication;

  const product = new Product({
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Termo',
    description: 'Termo térmico',
    imageUrl: 'https://example.com/termo.jpg',
    priceInCents: 75000,
    stock: 12,
  });
  const getProductsUseCase = { execute: jest.fn() };
  const getProductByIdUseCase = { execute: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    getProductsUseCase.execute.mockResolvedValue(ok([product]));
    getProductByIdUseCase.execute.mockResolvedValue(ok(product));

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        { provide: GetProductsUseCase, useValue: getProductsUseCase },
        { provide: GetProductByIdUseCase, useValue: getProductByIdUseCase },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/api/v1/products (GET) returns the product response contract', () => {
    return request(app.getHttpServer())
      .get('/api/v1/products')
      .expect(200)
      .expect([
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Termo',
          description: 'Termo térmico',
          imageUrl: 'https://example.com/termo.jpg',
          priceInCents: 75000,
          stock: 12,
        },
      ]);
  });
});
