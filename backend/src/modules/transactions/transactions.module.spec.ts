import { jest } from '@jest/globals';
import { TransactionsModule } from './transactions.module';

describe('TransactionsModule', () => {
  beforeEach(() => jest.clearAllMocks());

  it('exports the module class', () => {
    expect(TransactionsModule).toBeDefined();
  });
});
