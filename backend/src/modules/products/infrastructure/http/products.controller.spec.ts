import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpException } from '@nestjs/common';
import { err, ok } from 'neverthrow';
import { domainError } from '../../../../shared/rop/rop.helper';
import { GetProductsUseCase } from '../../application/use-cases/get-products.use-case';
import { GetProductByIdUseCase } from '../../application/use-cases/get-product-by-id.use-case';
import { Product } from '../../domain/entities/product.entity';
import { ProductsController } from './products.controller';

describe('ProductsController', () => {
  let controller: ProductsController;
  let getProductsUseCase: jest.Mocked<Pick<GetProductsUseCase, 'execute'>>;
  let getProductByIdUseCase: jest.Mocked<
    Pick<GetProductByIdUseCase, 'execute'>
  >;

  const product = new Product({
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Termo',
    description: 'Termo térmico',
    imageUrl: 'https://example.com/termo.jpg',
    priceInCents: 75000,
    stock: 12,
  });
  const productResponse = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Termo',
    description: 'Termo térmico',
    imageUrl: 'https://example.com/termo.jpg',
    priceInCents: 75000,
    stock: 12,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    getProductsUseCase = { execute: jest.fn() };
    getProductByIdUseCase = { execute: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        { provide: GetProductsUseCase, useValue: getProductsUseCase },
        { provide: GetProductByIdUseCase, useValue: getProductByIdUseCase },
      ],
    }).compile();

    controller = module.get(ProductsController);
  });

  it('findAll returns products on success', async () => {
    getProductsUseCase.execute.mockResolvedValue(ok([product]));

    await expect(controller.findAll()).resolves.toEqual([productResponse]);
  });

  it('findAll throws an HttpException for a domain error', async () => {
    getProductsUseCase.execute.mockResolvedValue(
      err(
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al obtener el catálogo de productos',
        ),
      ) as never,
    );

    await expect(controller.findAll()).rejects.toBeInstanceOf(HttpException);
  });

  it('findOne returns a product on success', async () => {
    getProductByIdUseCase.execute.mockResolvedValue(ok(product));

    await expect(controller.findOne(product.id)).resolves.toEqual(
      productResponse,
    );
  });

  it('findOne throws an HttpException for NOT_FOUND', async () => {
    getProductByIdUseCase.execute.mockResolvedValue(
      err(
        domainError('NOT_FOUND', `Producto ${product.id} no encontrado`),
      ) as never,
    );

    await expect(controller.findOne(product.id)).rejects.toMatchObject({
      response: {
        code: 'NOT_FOUND',
        message: `Producto ${product.id} no encontrado`,
      },
      status: 404,
    });
  });
});
