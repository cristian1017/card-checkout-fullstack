import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductOrmEntity } from './product.orm-entity';
import { TypeOrmProductRepository } from './typeorm-product.repository';

describe('TypeOrmProductRepository', () => {
  let repository: TypeOrmProductRepository;
  let ormRepository: jest.Mocked<Pick<Repository<ProductOrmEntity>, 'find' | 'findOne'>>;

  const row = Object.assign(new ProductOrmEntity(), {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Lámpara',
    description: 'Lámpara LED',
    imageUrl: 'https://example.com/lampara.jpg',
    priceInCents: 145000,
    stock: 6,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    ormRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypeOrmProductRepository,
        {
          provide: getRepositoryToken(ProductOrmEntity),
          useValue: ormRepository,
        },
      ],
    }).compile();

    repository = module.get(TypeOrmProductRepository);
  });

  it('findAll returns ordered products mapped to the domain', async () => {
    ormRepository.find.mockResolvedValue([row]);

    const result = await repository.findAll();

    expect(ormRepository.find).toHaveBeenCalledWith({
      order: { createdAt: 'ASC' },
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: row.id,
      name: row.name,
      priceInCents: row.priceInCents,
      stock: row.stock,
    });
  });

  it('findAll maps an empty result', async () => {
    ormRepository.find.mockResolvedValue([]);

    await expect(repository.findAll()).resolves.toEqual([]);
  });

  it('findById returns a product mapped to the domain', async () => {
    ormRepository.findOne.mockResolvedValue(row);

    const result = await repository.findById(row.id);

    expect(ormRepository.findOne).toHaveBeenCalledWith({
      where: { id: row.id },
    });
    expect(result?.id).toBe(row.id);
  });

  it('findById returns null when no product exists', async () => {
    ormRepository.findOne.mockResolvedValue(null);

    await expect(repository.findById(row.id)).resolves.toBeNull();
  });
});
