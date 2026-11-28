import { jest } from '@jest/globals';
import { DeliveriesModule } from './deliveries.module';

describe('DeliveriesModule', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exports the module class', () => {
    expect(DeliveriesModule).toBeDefined();
  });
});
