import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../../domain/entities/customer.entity';
import type { CustomerRepositoryPort } from '../../domain/ports/customer.repository.port';
import { CustomerOrmEntity } from './customer.orm-entity';

@Injectable()
export class TypeOrmCustomerRepository implements CustomerRepositoryPort {
  constructor(
    @InjectRepository(CustomerOrmEntity)
    private readonly ormRepository: Repository<CustomerOrmEntity>,
  ) {}

  async findById(id: string): Promise<Customer | null> {
    const row = await this.ormRepository.findOne({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<Customer | null> {
    const row = await this.ormRepository.findOne({
      where: { email: email.trim().toLowerCase() },
    });
    return row ? this.toDomain(row) : null;
  }

  async save(data: Omit<Customer, 'id'>): Promise<Customer> {
    const entity = this.ormRepository.create({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
    });
    const saved = await this.ormRepository.save(entity);
    return this.toDomain(saved);
  }

  async update(customer: Customer): Promise<Customer> {
    const saved = await this.ormRepository.save({
      id: customer.id,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
    });
    return this.toDomain(saved);
  }

  private toDomain(row: CustomerOrmEntity): Customer {
    return new Customer({
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
    });
  }
}