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
import { GetProductByIdUseCase } from '../../application/use-cases/get-product-by-id.use-case';
import { DomainErrorResponseDto } from '../../../../shared/rop/domain-error.dto';
import { ProductResponseDto } from './dto/product-response.dto';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProductsUseCase: GetProductsUseCase,
    private readonly getProductByIdUseCase: GetProductByIdUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar productos disponibles con su stock' })
  @ApiResponse({
    status: 200,
    description: 'Listado de productos',
    type: ProductResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 502,
    description: 'Error al obtener el catálogo de productos',
    type: DomainErrorResponseDto,
  })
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
    return result.value.map(ProductResponseDto.fromDomain);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle y stock de un producto por ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Producto encontrado',
    type: ProductResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado (NOT_FOUND)',
    type: DomainErrorResponseDto,
  })
  @ApiResponse({
    status: 502,
    description: 'Error al consultar el producto (EXTERNAL_GATEWAY_ERROR)',
    type: DomainErrorResponseDto,
  })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.getProductByIdUseCase.execute(id);
    if (result.isErr()) {
      throw new HttpException(
        {
          code: result.error.code,
          message: result.error.message,
        },
        mapDomainErrorToHttpStatus(result.error.code),
      );
    }
    return ProductResponseDto.fromDomain(result.value);
  }
}
