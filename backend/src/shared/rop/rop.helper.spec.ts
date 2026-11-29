import { jest } from '@jest/globals';
import { HttpException, HttpStatus } from '@nestjs/common';
import { err, ok } from 'neverthrow';
import {
  mapDomainErrorToHttpStatus,
  domainError,
  type AppResult,
  type AppResultAsync,
  unwrapAppResultOrThrow,
} from './rop.helper';

describe('ROP helper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps every supported domain error code to HTTP status', () => {
    expect(mapDomainErrorToHttpStatus('VALIDATION_ERROR')).toBe(
      HttpStatus.BAD_REQUEST,
    );
    expect(mapDomainErrorToHttpStatus('NOT_FOUND')).toBe(HttpStatus.NOT_FOUND);
    expect(mapDomainErrorToHttpStatus('OUT_OF_STOCK')).toBe(
      HttpStatus.CONFLICT,
    );
    expect(mapDomainErrorToHttpStatus('CONFLICT')).toBe(HttpStatus.CONFLICT);
    expect(mapDomainErrorToHttpStatus('PAYMENT_FAILED')).toBe(
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
    expect(mapDomainErrorToHttpStatus('EXTERNAL_GATEWAY_ERROR')).toBe(
      HttpStatus.BAD_GATEWAY,
    );
  });

  it('uses internal server error for an unknown code', () => {
    expect(mapDomainErrorToHttpStatus('UNKNOWN' as never)).toBe(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  });

  it('supports successful and failed AppResult values', () => {
    const success: AppResult<string> = ok('value');
    const failure: AppResult<string> = err(
      domainError('NOT_FOUND', 'No existe'),
    );

    expect(success.isOk()).toBe(true);
    expect(success._unsafeUnwrap()).toBe('value');
    expect(failure.isErr()).toBe(true);
    expect(failure._unsafeUnwrapErr().code).toBe('NOT_FOUND');
  });

  it('unwraps successful results', () => {
    expect(unwrapAppResultOrThrow(ok('value'))).toBe('value');
  });

  it('maps domain errors to HttpException body and status', () => {
    const failure: AppResult<string> = err(
      domainError('OUT_OF_STOCK', 'Stock insuficiente'),
    );
    let thrown: unknown;

    try {
      unwrapAppResultOrThrow(failure);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(HttpException);
    if (thrown instanceof HttpException) {
      expect(thrown.getStatus()).toBe(HttpStatus.CONFLICT);
      expect(thrown.getResponse()).toEqual({
        code: 'OUT_OF_STOCK',
        message: 'Stock insuficiente',
      });
    }
  });

  it('supports AppResultAsync values', async () => {
    const successAsync: AppResultAsync<number> = (
      await import('neverthrow')
    ).okAsync(42);

    await expect(successAsync).resolves.toMatchObject({
      value: 42,
    });

    const failureAsync: AppResultAsync<number> = (
      await import('neverthrow')
    ).errAsync(domainError('PAYMENT_FAILED', 'Pago rechazado'));

    const failure = await failureAsync;
    expect(failure.isErr()).toBe(true);
    expect(failure._unsafeUnwrapErr().code).toBe('PAYMENT_FAILED');
  });

  it('re-exports domainError', () => {
    expect(domainError('CONFLICT', 'Conflicto')).toEqual({
      code: 'CONFLICT',
      message: 'Conflicto',
      details: undefined,
    });
  });
});
