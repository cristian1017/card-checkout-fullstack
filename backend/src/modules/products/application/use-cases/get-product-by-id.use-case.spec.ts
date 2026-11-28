import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PRODUCT_REPOSITORY,
  ProductRepositoryPort,
} from '../../domain/ports/product.repository.port';
import { Product } from '../../domain/entities/product.entity';
import { GetProductByIdUseCase } from './get-product-by-id.use-case';

describe('GetProductByIdUseCase', () => {
  let useCase: GetProductByIdUseCase;
  let repository: jest.Mocked<ProductRepositoryPort>;

  const product = new Product({
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Mochila',
    description: 'Mochila urbana',
    imageUrl: 'https://example.com/mochila.jpg',
    priceInCents: 120000,
    stock: 10,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetProductByIdUseCase,
        { provide: PRODUCT_REPOSITORY, useValue: repository },
      ],
    }).compile();

    useCase = module.get(GetProductByIdUseCase);
  });

  it('returns the product by id', async () => {
    repository.findById.mockResolvedValue(product);

    const result = await useCase.execute(product.id);

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toBe(product);
    expect(repository.findById).toHaveBeenCalledWith(product.id);
  });

  it('returns NOT_FOUND when the product does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    const result = await useCase.execute(product.id);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'NOT_FOUND',
      message: `Producto ${product.id} no encontrado`,
    });
  });

  it('maps repository failures to EXTERNAL_GATEWAY_ERROR', async () => {
    repository.findById.mockRejectedValue(new Error('database unavailable'));

    const result = await useCase.execute(product.id);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr()).toEqual({
      code: 'EXTERNAL_GATEWAY_ERROR',
      message: 'Error al consultar el producto por identificador',
    });
  });
});
