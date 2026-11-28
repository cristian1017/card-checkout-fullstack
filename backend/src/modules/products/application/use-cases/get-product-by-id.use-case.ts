import { Inject, Injectable } from '@nestjs/common';
import { err, ok, ResultAsync } from 'neverthrow';
import {
  AppResultAsync,
  domainError,
} from '../../../../shared/rop/rop.helper';
import type { Product } from '../../domain/entities/product.entity';
import {
  PRODUCT_REPOSITORY,
  type ProductRepositoryPort,
} from '../../domain/ports/product.repository.port';

@Injectable()
export class GetProductByIdUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  execute(id: string): AppResultAsync<Product> {
    return ResultAsync.fromPromise(
      this.productRepository.findById(id),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al consultar el producto por identificador',
        ),
    ).andThen((product) => {
      if (!product) {
        return err(domainError('NOT_FOUND', `Producto ${id} no encontrado`));
      }
      return ok(product);
    });
  }
}