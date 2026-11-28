import type { Delivery, DeliveryStatus } from '../entities/delivery.entity';

export const DELIVERY_REPOSITORY = Symbol('DELIVERY_REPOSITORY');

export interface CreateDeliveryData {
  transactionId: string;
  customerId: string;
  productId: string;
  address: string;
  city: string;
  department: string;
  postalCode?: string | null;
  status: DeliveryStatus;
}

export interface DeliveryRepositoryPort {
  create(data: CreateDeliveryData): Promise<Delivery>;
  findByTransactionId(transactionId: string): Promise<Delivery | null>;
  updateStatusByTransactionId(
    transactionId: string,
    status: DeliveryStatus,
  ): Promise<Delivery | null>;
}