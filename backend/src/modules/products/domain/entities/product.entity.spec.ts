import { jest } from '@jest/globals';
import { Product, ProductProps } from './product.entity';

describe('Product', () => {
  const validProps: ProductProps = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Auriculares',
    description: 'Auriculares inalámbricos',
    imageUrl: 'https://example.com/audifonos.jpg',
    priceInCents: 250000,
    stock: 8,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a product with its properties', () => {
    const product = new Product(validProps);

    expect(product).toEqual(validProps);
  });

  it('rejects a price equal to zero', () => {
    expect(
      () => new Product({ ...validProps, priceInCents: 0 }),
    ).toThrow('El precio del producto debe ser superior a cero');
  });

  it('rejects a negative price', () => {
    expect(
      () => new Product({ ...validProps, priceInCents: -1 }),
    ).toThrow('El precio del producto debe ser superior a cero');
  });

  it('rejects a negative stock', () => {
    expect(
      () => new Product({ ...validProps, stock: -1 }),
    ).toThrow('El stock del producto no puede ser negativo');
  });

  it('returns true when enough stock is available', () => {
    const product = new Product(validProps);

    expect(product.hasStock()).toBe(true);
    expect(product.hasStock(8)).toBe(true);
  });

  it('returns false for a quantity without stock', () => {
    const product = new Product(validProps);

    expect(product.hasStock(0)).toBe(false);
    expect(product.hasStock(-1)).toBe(false);
    expect(product.hasStock(9)).toBe(false);
  });
});
