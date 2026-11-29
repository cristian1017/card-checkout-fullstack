import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DeepPartial, FindOneOptions } from 'typeorm';
import { CustomerOrmEntity } from './customer.orm-entity';
import { TypeOrmCustomerRepository } from './typeorm-customer.repository';

type CustomerRepositoryMock = {
  findOne: jest.Mock<
    (
      options: FindOneOptions<CustomerOrmEntity>,
    ) => Promise<CustomerOrmEntity | null>
  >;
  create: jest.Mock<
    (entityLike: DeepPartial<CustomerOrmEntity>) => CustomerOrmEntity
  >;
  save: jest.Mock<
    (entity: DeepPartial<CustomerOrmEntity>) => Promise<CustomerOrmEntity>
  >;
};

describe('TypeOrmCustomerRepository', () => {
  let repository: TypeOrmCustomerRepository;
  let ormRepository: CustomerRepositoryMock;

  const row = Object.assign(new CustomerOrmEntity(), {
    id: '550e8400-e29b-41d4-a716-446655440000',
    fullName: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    ormRepository = {
      findOne:
        jest.fn<
          (
            options: FindOneOptions<CustomerOrmEntity>,
          ) => Promise<CustomerOrmEntity | null>
        >(),
      create:
        jest.fn<
          (entityLike: DeepPartial<CustomerOrmEntity>) => CustomerOrmEntity
        >(),
      save: jest.fn<
        (entity: DeepPartial<CustomerOrmEntity>) => Promise<CustomerOrmEntity>
      >(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypeOrmCustomerRepository,
        {
          provide: getRepositoryToken(CustomerOrmEntity),
          useValue: ormRepository,
        },
      ],
    }).compile();

    repository = module.get(TypeOrmCustomerRepository);
  });

  it('findById maps a found row to a customer', async () => {
    ormRepository.findOne.mockResolvedValue(row);

    const result = await repository.findById(row.id);

    expect(ormRepository.findOne).toHaveBeenCalledWith({
      where: { id: row.id },
    });
    expect(result?.id).toBe(row.id);
  });

  it('findById returns null', async () => {
    ormRepository.findOne.mockResolvedValue(null);

    await expect(repository.findById(row.id)).resolves.toBeNull();
  });

  it('findByEmail normalizes and maps an email lookup', async () => {
    ormRepository.findOne.mockResolvedValue(row);

    const result = await repository.findByEmail('  JOHN.DOE@EXAMPLE.COM  ');

    expect(ormRepository.findOne).toHaveBeenCalledWith({
      where: { email: 'john.doe@example.com' },
    });
    expect(result?.email).toBe('john.doe@example.com');
  });

  it('findByEmail returns null', async () => {
    ormRepository.findOne.mockResolvedValue(null);

    await expect(
      repository.findByEmail('missing@example.com'),
    ).resolves.toBeNull();
  });

  it('save creates, persists and maps a customer', async () => {
    ormRepository.create.mockReturnValue(row);
    ormRepository.save.mockResolvedValue(row);

    const result = await repository.save({
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
    });

    expect(ormRepository.create).toHaveBeenCalledWith({
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
    });
    expect(result.id).toBe(row.id);
  });

  it('update persists and maps a customer', async () => {
    ormRepository.save.mockResolvedValue(row);

    const result = await repository.update({
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
    });

    expect(ormRepository.save).toHaveBeenCalledWith({
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
    });
    expect(result.id).toBe(row.id);
  });
});
