import {
  Controller,
  Get,
  HttpException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { mapDomainErrorToHttpStatus } from '../../../../shared/rop/rop.helper';
import { GetProductsUseCase } from '../../application/use-cases/get-products.use-case';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProductsUseCase: GetProductsUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar productos disponibles con su stock' })
  @ApiResponse({ status: 200, description: 'Listado de productos' })
  async findAll() {
    const result = await this.getProductsUseCase.execute();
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
  }
}