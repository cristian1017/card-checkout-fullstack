import { jest } from '@jest/globals';
import { CustomersModule } from './customers.module';

describe('CustomersModule', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exports the module class', () => {
    expect(CustomersModule).toBeDefined();
  });
});
