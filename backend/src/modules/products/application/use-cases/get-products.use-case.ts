import { Inject, Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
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
export class GetProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  execute(): AppResultAsync<Product[]> {
    return ResultAsync.fromPromise(
      this.productRepository.findAll(),
      () =>
        domainError(
          'EXTERNAL_GATEWAY_ERROR',
          'Error al obtener el catálogo de productos',
        ),
    );
  }
}