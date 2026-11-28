import { jest } from '@jest/globals';
import { Customer, CustomerProps } from './customer.entity';

describe('Customer', () => {
  const validProps: CustomerProps = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    fullName: '  John Doe  ',
    email: '  JOHN.DOE@EXAMPLE.COM ',
    phone: '  +1234567890  ',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a normalized customer', () => {
    const customer = new Customer(validProps);

    expect(customer).toEqual({
      id: validProps.id,
      fullName: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
    });
  });

  it('rejects an empty full name', () => {
    expect(() => new Customer({ ...validProps, fullName: '   ' }))
      .toThrow('Customer fullName is required');
  });

  it('rejects an invalid email', () => {
    expect(() => new Customer({ ...validProps, email: 'invalid-email' }))
      .toThrow('Customer email is invalid');
  });

  it('rejects an empty phone', () => {
    expect(() => new Customer({ ...validProps, phone: '   ' }))
      .toThrow('Customer phone is required');
  });
});
