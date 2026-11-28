import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Delivery, type DeliveryStatus } from '../../domain/entities/delivery.entity';
import type {
  CreateDeliveryData,
  DeliveryRepositoryPort,
} from '../../domain/ports/delivery.repository.port';
import { DeliveryOrmEntity } from './delivery.orm-entity';

@Injectable()
export class TypeOrmDeliveryRepository implements DeliveryRepositoryPort {
  constructor(
    @InjectRepository(DeliveryOrmEntity)
    private readonly ormRepository: Repository<DeliveryOrmEntity>,
  ) {}

  async create(data: CreateDeliveryData): Promise<Delivery> {
    const entity = this.ormRepository.create({
      transactionId: data.transactionId,
      customerId: data.customerId,
      productId: data.productId,
      address: data.address,
      city: data.city,
      department: data.department,
      postalCode: data.postalCode ?? null,
      status: data.status,
    });
    const saved = await this.ormRepository.save(entity);
    return this.toDomain(saved);
  }

  async findByTransactionId(transactionId: string): Promise<Delivery | null> {
    const row = await this.ormRepository.findOne({
      where: { transactionId },
    });
    return row ? this.toDomain(row) : null;
  }

  async updateStatusByTransactionId(
    transactionId: string,
    status: DeliveryStatus,
  ): Promise<Delivery | null> {
    const existing = await this.ormRepository.findOne({
      where: { transactionId },
    });
    if (!existing) {
      return null;
    }

    existing.status = status;
    const saved = await this.ormRepository.save(existing);
    return this.toDomain(saved);
  }

  private toDomain(row: DeliveryOrmEntity): Delivery {
    return new Delivery({
      id: row.id,
      transactionId: row.transactionId,
      customerId: row.customerId,
      productId: row.productId,
      address: row.address,
      city: row.city,
      department: row.department,
      postalCode: row.postalCode,
      status: row.status,
    });
  }
}