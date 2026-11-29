import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, FindOneOptions } from 'typeorm';
import { CustomerOrmEntity } from '../../../customers/infrastructure/persistence/customer.orm-entity';
import { DeliveryOrmEntity } from '../../../deliveries/infrastructure/persistence/delivery.orm-entity';
import { ProductOrmEntity } from '../../../products/infrastructure/persistence/product.orm-entity';
import { TransactionOrmEntity } from './transaction.orm-entity';
import { TypeOrmTransactionRepository } from './typeorm-transaction.repository';

type TransactionManagerMock = {
  getRepository: (entity: unknown) => unknown;
};

const asyncMock = () => jest.fn<(...args: unknown[]) => Promise<unknown>>();

const syncMock = () => jest.fn<(...args: unknown[]) => unknown>();

describe('TypeOrmTransactionRepository', () => {
  let repository: TypeOrmTransactionRepository;
  let ormRepository: {
    findOne: jest.Mock<
      (
        options: FindOneOptions<TransactionOrmEntity>,
      ) => Promise<TransactionOrmEntity | null>
    >;
  };
  let dataSource: {
    transaction: jest.Mock<
      (
        callback: (manager: TransactionManagerMock) => Promise<unknown>,
      ) => Promise<unknown>
    >;
  };

  const txRow = Object.assign(new TransactionOrmEntity(), {
    id: 'tx-1',
    reference: 'CHK-TEST',
    productId: 'product-1',
    customerId: 'customer-1',
    deliveryId: 'delivery-1',
    quantity: 2,
    productAmountInCents: 500000,
    baseFeeInCents: 200000,
    deliveryFeeInCents: 500000,
    totalAmountInCents: 1200000,
    status: 'PENDING',
    gatewayTransactionId: null,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    ormRepository = {
      findOne:
        jest.fn<
          (
            options: FindOneOptions<TransactionOrmEntity>,
          ) => Promise<TransactionOrmEntity | null>
        >(),
    };
    dataSource = {
      transaction:
        jest.fn<
          (
            callback: (manager: TransactionManagerMock) => Promise<unknown>,
          ) => Promise<unknown>
        >(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypeOrmTransactionRepository,
        {
          provide: getRepositoryToken(TransactionOrmEntity),
          useValue: ormRepository,
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    repository = module.get(TypeOrmTransactionRepository);
  });

  it('findById maps a found transaction', async () => {
    ormRepository.findOne.mockResolvedValue(txRow);

    await expect(repository.findById('tx-1')).resolves.toMatchObject({
      id: 'tx-1',
      reference: 'CHK-TEST',
    });
  });

  it('findById returns null', async () => {
    ormRepository.findOne.mockResolvedValue(null);
    await expect(repository.findById('tx-1')).resolves.toBeNull();
  });

  it('createPendingCheckout returns PRODUCT_NOT_FOUND', async () => {
    const productRepo = {
      findOne: asyncMock().mockResolvedValue(null),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === ProductOrmEntity) return productRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    await expect(
      repository.createPendingCheckout({
        reference: 'CHK-TEST',
        productId: 'missing',
        quantity: 1,
        baseFeeInCents: 200000,
        deliveryFeeInCents: 500000,
        customer: { fullName: 'Ana', email: 'ANA@EXAMPLE.COM', phone: '300' },
        delivery: {
          address: 'Calle',
          city: 'Medellín',
          department: 'Antioquia',
        },
      }),
    ).resolves.toEqual({ ok: false, reason: 'PRODUCT_NOT_FOUND' });
  });

  it('createPendingCheckout returns OUT_OF_STOCK', async () => {
    const productRepo = {
      findOne: asyncMock().mockResolvedValue({
        id: 'product-1',
        priceInCents: 250000,
        stock: 1,
      }),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === ProductOrmEntity) return productRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    await expect(
      repository.createPendingCheckout({
        reference: 'CHK-TEST',
        productId: 'product-1',
        quantity: 2,
        baseFeeInCents: 200000,
        deliveryFeeInCents: 500000,
        customer: { fullName: 'Ana', email: 'ana@example.com', phone: '300' },
        delivery: {
          address: 'Calle',
          city: 'Medellín',
          department: 'Antioquia',
        },
      }),
    ).resolves.toEqual({ ok: false, reason: 'OUT_OF_STOCK' });
  });

  it('createPendingCheckout creates customer, delivery and transaction', async () => {
    const product = { id: 'product-1', priceInCents: 250000, stock: 10 };
    const customer = Object.assign(new CustomerOrmEntity(), {
      id: 'customer-1',
      fullName: 'Ana',
      email: 'ana@example.com',
      phone: '300',
    });
    const delivery = Object.assign(new DeliveryOrmEntity(), {
      id: 'delivery-1',
      transactionId: 'tx-1',
    });
    const productRepo = { findOne: asyncMock().mockResolvedValue(product) };
    const customerRepo = {
      findOne: asyncMock().mockResolvedValue(null),
      create: syncMock().mockReturnValue(customer),
      save: asyncMock().mockResolvedValue(customer),
    };
    const txRepo = {
      create: syncMock().mockReturnValue(txRow),
      save: asyncMock()
        .mockResolvedValueOnce(txRow)
        .mockResolvedValueOnce(txRow),
    };
    const deliveryRepo = {
      create: syncMock().mockReturnValue(delivery),
      save: asyncMock().mockResolvedValue(delivery),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === ProductOrmEntity) return productRepo;
        if (entity === CustomerOrmEntity) return customerRepo;
        if (entity === DeliveryOrmEntity) return deliveryRepo;
        if (entity === TransactionOrmEntity) return txRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    const result = await repository.createPendingCheckout({
      reference: 'CHK-TEST',
      productId: 'product-1',
      quantity: 2,
      baseFeeInCents: 200000,
      deliveryFeeInCents: 500000,
      customer: { fullName: 'Ana', email: 'ANA@EXAMPLE.COM', phone: '300' },
      delivery: {
        address: ' Calle ',
        city: ' Medellín ',
        department: ' Antioquia ',
        postalCode: ' 050001 ',
      },
    });

    expect(result.ok).toBe(true);
    expect(customerRepo.findOne).toHaveBeenCalledWith({
      where: { email: 'ana@example.com' },
    });
  });

  it('settlePaymentAtomic returns TRANSACTION_NOT_FOUND', async () => {
    const txRepo = { findOne: asyncMock().mockResolvedValue(null) };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === TransactionOrmEntity) return txRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    await expect(
      repository.settlePaymentAtomic({
        transactionId: 'missing',
        status: 'APPROVED',
        gatewayTransactionId: 'gateway-1',
      }),
    ).resolves.toEqual({ ok: false, reason: 'TRANSACTION_NOT_FOUND' });
  });

  it('settlePaymentAtomic returns TRANSACTION_NOT_PENDING', async () => {
    const txRepo = {
      findOne: asyncMock().mockResolvedValue({
        ...txRow,
        status: 'APPROVED',
      }),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === TransactionOrmEntity) return txRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    await expect(
      repository.settlePaymentAtomic({
        transactionId: 'tx-1',
        status: 'DECLINED',
        gatewayTransactionId: 'gateway-1',
      }),
    ).resolves.toEqual({ ok: false, reason: 'TRANSACTION_NOT_PENDING' });
  });

  it('settlePaymentAtomic detects insufficient stock', async () => {
    const txRepo = { findOne: asyncMock().mockResolvedValue({ ...txRow }) };
    const queryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockReturnThis(),
      execute: asyncMock().mockResolvedValue({ raw: [] }),
    };
    const productRepo = {
      createQueryBuilder: syncMock().mockReturnValue(queryBuilder),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === TransactionOrmEntity) return txRepo;
        if (entity === ProductOrmEntity) return productRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    await expect(
      repository.settlePaymentAtomic({
        transactionId: 'tx-1',
        status: 'APPROVED',
        gatewayTransactionId: 'gateway-1',
      }),
    ).resolves.toEqual({
      ok: false,
      reason: 'INSUFFICIENT_STOCK_ON_SETTLEMENT',
    });
  });

  it('settlePaymentAtomic settles approved payment and assigns delivery', async () => {
    const tx = Object.assign(new TransactionOrmEntity(), txRow);
    const delivery = Object.assign(new DeliveryOrmEntity(), {
      id: 'delivery-1',
      status: 'PENDING_PAYMENT',
    });
    const txRepo = {
      findOne: asyncMock().mockResolvedValue(tx),
      save: asyncMock().mockResolvedValue(tx),
    };
    const queryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      returning: jest.fn().mockReturnThis(),
      execute: asyncMock().mockResolvedValue({ raw: [{ stock: 8 }] }),
    };
    const productRepo = {
      createQueryBuilder: syncMock().mockReturnValue(queryBuilder),
    };
    const deliveryRepo = {
      findOne: asyncMock().mockResolvedValue(delivery),
      save: asyncMock().mockResolvedValue(delivery),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === TransactionOrmEntity) return txRepo;
        if (entity === ProductOrmEntity) return productRepo;
        if (entity === DeliveryOrmEntity) return deliveryRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    const result = await repository.settlePaymentAtomic({
      transactionId: 'tx-1',
      status: 'APPROVED',
      gatewayTransactionId: 'gateway-1',
    });

    expect(result.ok).toBe(true);
    expect(delivery.status).toBe('ASSIGNED');
  });

  it('settlePaymentAtomic cancels delivery for declined payment', async () => {
    const tx = Object.assign(new TransactionOrmEntity(), txRow);
    const delivery = Object.assign(new DeliveryOrmEntity(), {
      id: 'delivery-1',
      status: 'PENDING_PAYMENT',
    });
    const txRepo = {
      findOne: asyncMock().mockResolvedValue(tx),
      save: asyncMock().mockResolvedValue(tx),
    };
    const deliveryRepo = {
      findOne: asyncMock().mockResolvedValue(delivery),
      save: asyncMock().mockResolvedValue(delivery),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === TransactionOrmEntity) return txRepo;
        if (entity === DeliveryOrmEntity) return deliveryRepo;
        return {};
      }),
    };
    dataSource.transaction.mockImplementation((callback) => callback(manager));

    const result = await repository.settlePaymentAtomic({
      transactionId: 'tx-1',
      status: 'DECLINED',
      gatewayTransactionId: 'gateway-1',
    });

    expect(result.ok).toBe(true);
    expect(delivery.status).toBe('CANCELLED');
  });
});
