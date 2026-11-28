import { jest } from '@jest/globals';
import { DomainErrorResponseDto } from './domain-error.dto';

describe('DomainErrorResponseDto', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('holds an ROP domain error response', () => {
    const dto = new DomainErrorResponseDto();
    dto.code = 'NOT_FOUND';
    dto.message = 'Producto no encontrado';
    dto.details = { resourceId: 'product-1' };

    expect(dto).toEqual({
      code: 'NOT_FOUND',
      message: 'Producto no encontrado',
      details: { resourceId: 'product-1' },
    });
  });

  it('allows details to be omitted', () => {
    const dto = new DomainErrorResponseDto();
    dto.code = 'VALIDATION_ERROR';
    dto.message = 'Datos inválidos';

    expect(dto.details).toBeUndefined();
  });
});
