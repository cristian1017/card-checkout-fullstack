import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DeepPartial, FindOneOptions } from 'typeorm';
import { DeliveryOrmEntity } from './delivery.orm-entity';
import { TypeOrmDeliveryRepository } from './typeorm-delivery.repository';

type DeliveryRepositoryMock = {
  create: jest.Mock<
    (entityLike: DeepPartial<DeliveryOrmEntity>) => DeliveryOrmEntity
  >;
  save: jest.Mock<
    (entity: DeepPartial<DeliveryOrmEntity>) => Promise<DeliveryOrmEntity>
  >;
  findOne: jest.Mock<
    (
      options: FindOneOptions<DeliveryOrmEntity>,
    ) => Promise<DeliveryOrmEntity | null>
  >;
};

describe('TypeOrmDeliveryRepository', () => {
  let repository: TypeOrmDeliveryRepository;
  let ormRepository: DeliveryRepositoryMock;

  const row = Object.assign(new DeliveryOrmEntity(), {
    id: 'delivery-1',
    transactionId: '550e8400-e29b-41d4-a716-446655440000',
    customerId: 'customer-1',
    productId: 'product-1',
    address: 'Calle 123',
    city: 'Medellín',
    department: 'Antioquia',
    postalCode: '050001',
    status: 'PENDING_PAYMENT',
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    ormRepository = {
      create:
        jest.fn<
          (entityLike: DeepPartial<DeliveryOrmEntity>) => DeliveryOrmEntity
        >(),
      save: jest.fn<
        (entity: DeepPartial<DeliveryOrmEntity>) => Promise<DeliveryOrmEntity>
      >(),
      findOne:
        jest.fn<
          (
            options: FindOneOptions<DeliveryOrmEntity>,
          ) => Promise<DeliveryOrmEntity | null>
        >(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypeOrmDeliveryRepository,
        {
          provide: getRepositoryToken(DeliveryOrmEntity),
          useValue: ormRepository,
        },
      ],
    }).compile();

    repository = module.get(TypeOrmDeliveryRepository);
  });

  it('create persists and maps a delivery with postal code', async () => {
    ormRepository.create.mockReturnValue(row);
    ormRepository.save.mockResolvedValue(row);

    const result = await repository.create({
      transactionId: row.transactionId,
      customerId: row.customerId,
      productId: row.productId,
      address: row.address,
      city: row.city,
      department: row.department,
      postalCode: row.postalCode,
      status: row.status,
    });

    expect(ormRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        transactionId: row.transactionId,
        postalCode: '050001',
      }),
    );
    expect(result.id).toBe(row.id);
  });

  it('create normalizes a missing postal code to null', async () => {
    const rowWithoutPostalCode = Object.assign(new DeliveryOrmEntity(), {
      ...row,
      postalCode: null,
    });
    ormRepository.create.mockReturnValue(rowWithoutPostalCode);
    ormRepository.save.mockResolvedValue(rowWithoutPostalCode);

    await repository.create({
      transactionId: row.transactionId,
      customerId: row.customerId,
      productId: row.productId,
      address: row.address,
      city: row.city,
      department: row.department,
      status: 'PENDING_PAYMENT',
    });

    expect(ormRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ postalCode: null }),
    );
  });

  it('findByTransactionId maps a found row', async () => {
    ormRepository.findOne.mockResolvedValue(row);

    const result = await repository.findByTransactionId(row.transactionId);

    expect(ormRepository.findOne).toHaveBeenCalledWith({
      where: { transactionId: row.transactionId },
    });
    expect(result?.transactionId).toBe(row.transactionId);
  });

  it('findByTransactionId returns null', async () => {
    ormRepository.findOne.mockResolvedValue(null);

    await expect(
      repository.findByTransactionId(row.transactionId),
    ).resolves.toBeNull();
  });

  it('updateStatusByTransactionId returns null when no delivery exists', async () => {
    ormRepository.findOne.mockResolvedValue(null);

    await expect(
      repository.updateStatusByTransactionId(row.transactionId, 'ASSIGNED'),
    ).resolves.toBeNull();
  });

  it('updateStatusByTransactionId updates and maps an existing delivery', async () => {
    ormRepository.findOne.mockResolvedValue(row);
    ormRepository.save.mockImplementation(async () => row);

    const result = await repository.updateStatusByTransactionId(
      row.transactionId,
      'ASSIGNED',
    );

    expect(row.status).toBe('ASSIGNED');
    expect(ormRepository.save).toHaveBeenCalledWith(row);
    expect(result?.status).toBe('ASSIGNED');
  });
});
