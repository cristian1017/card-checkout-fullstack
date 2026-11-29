import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { unwrapAppResultOrThrow } from '../../../../shared/rop/rop.helper';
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
    const customer = unwrapAppResultOrThrow(
      await this.getCustomerByIdUseCase.execute(id),
    );
    return CustomerResponseDto.fromDomain(customer);
  }
}
