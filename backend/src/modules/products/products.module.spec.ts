import { jest } from '@jest/globals';
import { ProductsModule } from './products.module';

describe('ProductsModule', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads the module export', () => {
    expect(ProductsModule).toBeDefined();
  });
});
