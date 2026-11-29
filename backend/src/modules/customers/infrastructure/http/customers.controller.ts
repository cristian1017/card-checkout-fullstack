import {
  Controller,
  Get,
  HttpException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { mapDomainErrorToHttpStatus } from '../../../../shared/rop/rop.helper';
import { GetCustomerByIdUseCase } from '../../application/use-cases/get-customer-by-id.use-case';
import { CustomerResponseDto } from './dto/customer-response.dto';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly getCustomerByIdUseCase: GetCustomerByIdUseCase,
  ) {}

  @Get(':id')
  @ApiOperation({ summary: 'Obtener datos de un cliente por ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Cliente encontrado',
    type: CustomerResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.getCustomerByIdUseCase.execute(id);
    if (result.isErr()) {
      throw new HttpException(
        {
          code: result.error.code,
          message: result.error.message,
        },
        mapDomainErrorToHttpStatus(result.error.code),
      );
    }
    return CustomerResponseDto.fromDomain(result.value);
  }
}
