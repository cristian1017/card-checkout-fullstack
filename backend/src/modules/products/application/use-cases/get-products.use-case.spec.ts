import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PRODUCT_REPOSITORY,
  ProductRepositoryPort,
} from '../../domain/ports/product.repository.port';
import { Product } from '../../domain/entities/product.entity';
import { GetProductsUseCase } from './get-products.use-case';

describe('GetProductsUseCase', () => {
  let useCase: GetProductsUseCase;
  let repository: jest.Mocked<ProductRepositoryPort>;

  const products: Product[] = [
    new Product({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Teclado',
      description: 'Teclado mecánico',
      imageUrl: 'https://example.com/teclado.jpg',
      priceInCents: 180000,
      stock: 5,
    }),
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetProductsUseCase,
        { provide: PRODUCT_REPOSITORY, useValue: repository },
      ],
    }).compile();

    useCase = module.get(GetProductsUseCase);
  });

  it('returns the product catalogue successfully', async () => {
    repository.findAll.mockResolvedValue(products);

    const result = await useCase.execute();

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toEqual(products);
    expect(repository.findAll).toHaveBeenCalledTimes(1);
  });

  it('maps repository failures to EXTERNAL_GATEWAY_ERROR', async () => {
    repository.findAll.mockRejectedValue(new Error('database unavailable'));

    const result = await useCase.execute();

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'EXTERNAL_GATEWAY_ERROR',
      message: 'Error al obtener el catálogo de productos',
    });
  });
});
