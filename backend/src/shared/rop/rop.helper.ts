import { HttpException, HttpStatus } from '@nestjs/common';
import { err, Err, ok, Ok, Result, ResultAsync } from 'neverthrow';
import { DomainError, domainError, DomainErrorCode } from './domain-error';

export type AppResult<T> = Result<T, DomainError>;
export type AppResultAsync<T> = ResultAsync<T, DomainError>;

export { err, Err, ok, Ok, Result, ResultAsync, domainError };
export type { DomainError, DomainErrorCode };

const ERROR_HTTP_STATUS_MAP: Record<DomainErrorCode, HttpStatus> = {
  VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  OUT_OF_STOCK: HttpStatus.CONFLICT,
  CONFLICT: HttpStatus.CONFLICT,
  PAYMENT_FAILED: HttpStatus.UNPROCESSABLE_ENTITY,
  EXTERNAL_GATEWAY_ERROR: HttpStatus.BAD_GATEWAY,
};

export const mapDomainErrorToHttpStatus = (code: DomainErrorCode): HttpStatus =>
  ERROR_HTTP_STATUS_MAP[code] ?? HttpStatus.INTERNAL_SERVER_ERROR;

export const unwrapAppResultOrThrow = <T>(result: AppResult<T>): T => {
  if (result.isErr()) {
    throw new HttpException(
      {
        code: result.error.code,
        message: result.error.message,
      },
      mapDomainErrorToHttpStatus(result.error.code),
    );
  }

  return result.value;
};
