import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Logger } from '@nestjs/common';
import { DeepPartial, FindManyOptions } from 'typeorm';
import { ProductOrmEntity } from './product.orm-entity';
import { ProductSeedService } from './product.seed';

type ProductSeedRepositoryMock = {
  count: jest.Mock<
    (options?: FindManyOptions<ProductOrmEntity>) => Promise<number>
  >;
  create: jest.Mock<
    (entities: DeepPartial<ProductOrmEntity>[]) => ProductOrmEntity[]
  >;
  save: jest.Mock<
    (entities: ProductOrmEntity[]) => Promise<ProductOrmEntity[]>
  >;
};

describe('ProductSeedService', () => {
  let service: ProductSeedService;
  let ormRepository: ProductSeedRepositoryMock;

  beforeEach(async () => {
    jest.clearAllMocks();
    ormRepository = {
      count:
        jest.fn<
          (options?: FindManyOptions<ProductOrmEntity>) => Promise<number>
        >(),
      create:
        jest.fn<
          (entities: DeepPartial<ProductOrmEntity>[]) => ProductOrmEntity[]
        >(),
      save: jest.fn<
        (entities: ProductOrmEntity[]) => Promise<ProductOrmEntity[]>
      >(),
    };

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductSeedService,
        {
          provide: getRepositoryToken(ProductOrmEntity),
          useValue: ormRepository,
        },
      ],
    }).compile();

    service = module.get(ProductSeedService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not seed when products already exist', async () => {
    ormRepository.count.mockResolvedValue(10);

    await service.onModuleInit();

    expect(ormRepository.count).toHaveBeenCalledTimes(1);
    expect(ormRepository.create).not.toHaveBeenCalled();
    expect(ormRepository.save).not.toHaveBeenCalled();
  });

  it('creates and saves ten initial products when the table is empty', async () => {
    const entities = Array.from({ length: 10 }, (_, index) =>
      Object.assign(new ProductOrmEntity(), { id: `product-${index + 1}` }),
    );
    ormRepository.count.mockResolvedValue(0);
    ormRepository.create.mockReturnValue(entities);
    ormRepository.save.mockResolvedValue(entities);

    await service.onModuleInit();

    expect(ormRepository.create).toHaveBeenCalledTimes(1);
    expect(ormRepository.create).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          name: expect.any(String),
          priceInCents: expect.any(Number),
          stock: expect.any(Number),
        }),
      ]),
    );
    expect(ormRepository.create.mock.calls[0]?.[0]).toHaveLength(10);
    expect(ormRepository.save).toHaveBeenCalledWith(entities);
  });
});
