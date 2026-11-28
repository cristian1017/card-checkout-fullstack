import { jest } from '@jest/globals';
import { Delivery, DeliveryProps } from './delivery.entity';

describe('Delivery', () => {
  const validProps: DeliveryProps = {
    id: 'delivery-1',
    transactionId: 'transaction-1',
    customerId: 'customer-1',
    productId: 'product-1',
    address: '  Calle 123  ',
    city: '  Medellín  ',
    department: '  Antioquia  ',
    postalCode: '  050001  ',
    status: 'PENDING_PAYMENT',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a normalized delivery', () => {
    const delivery = new Delivery(validProps);

    expect(delivery).toEqual({
      id: 'delivery-1',
      transactionId: 'transaction-1',
      customerId: 'customer-1',
      productId: 'product-1',
      address: 'Calle 123',
      city: 'Medellín',
      department: 'Antioquia',
      postalCode: '050001',
      status: 'PENDING_PAYMENT',
    });
  });

  it('normalizes undefined and blank postal codes to null', () => {
    expect(new Delivery({ ...validProps, postalCode: undefined }).postalCode)
      .toBeNull();
    expect(new Delivery({ ...validProps, postalCode: '   ' }).postalCode)
      .toBeNull();
  });

  it('rejects an empty address', () => {
    expect(() => new Delivery({ ...validProps, address: '   ' }))
      .toThrow('Delivery address is required');
  });

  it('rejects an empty city', () => {
    expect(() => new Delivery({ ...validProps, city: '   ' }))
      .toThrow('Delivery city is required');
  });

  it('rejects an empty department', () => {
    expect(() => new Delivery({ ...validProps, department: '   ' }))
      .toThrow('Delivery department is required');
  });

  it('assigns the delivery without mutating the original', () => {
    const delivery = new Delivery(validProps);
    const assigned = delivery.assign();

    expect(delivery.status).toBe('PENDING_PAYMENT');
    expect(assigned.status).toBe('ASSIGNED');
  });

  it('cancels the delivery without mutating the original', () => {
    const delivery = new Delivery(validProps);
    const cancelled = delivery.cancel();

    expect(delivery.status).toBe('PENDING_PAYMENT');
    expect(cancelled.status).toBe('CANCELLED');
  });
});
