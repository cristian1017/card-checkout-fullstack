import { jest } from '@jest/globals';
import { domainError } from './domain-error';

describe('domainError', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates an error without optional details', () => {
    expect(domainError('NOT_FOUND', 'Recurso no encontrado')).toEqual({
      code: 'NOT_FOUND',
      message: 'Recurso no encontrado',
      details: undefined,
    });
  });

  it('creates an error with optional details', () => {
    const details = { field: 'email', reason: 'invalid' };

    expect(
      domainError('VALIDATION_ERROR', 'Datos inválidos', details),
    ).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Datos inválidos',
      details,
    });
  });
});
