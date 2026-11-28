import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Logger } from '@nestjs/common';
import { Repository } from 'typeorm';
import { ProductOrmEntity } from './product.orm-entity';
import { ProductSeedService } from './product.seed';

describe('ProductSeedService', () => {
  let service: ProductSeedService;
  let ormRepository: jest.Mocked<
    Pick<Repository<ProductOrmEntity>, 'count' | 'create' | 'save'>
  >;

  beforeEach(async () => {
    jest.clearAllMocks();
    ormRepository = {
      count: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    jest.spyOn(Logger.prototype, 'log').mockImplementation();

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
    const entities = [{ id: 'one' }] as unknown as ProductOrmEntity[];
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
    expect(ormRepository.save).toHaveBeenCalledWith(entities);
  });
});
