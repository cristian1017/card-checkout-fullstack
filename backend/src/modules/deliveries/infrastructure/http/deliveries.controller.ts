import {
  Controller,
  Get,
  HttpException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { mapDomainErrorToHttpStatus } from '../../../../shared/rop/rop.helper';
import { GetDeliveryByTransactionIdUseCase } from '../../application/use-cases/get-delivery-by-transaction-id.use-case';

@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(
    private readonly getDeliveryByTransactionIdUseCase: GetDeliveryByTransactionIdUseCase,
  ) {}

  @Get(':transactionId')
  @ApiOperation({
    summary: 'Consultar la entrega asignada a una transacción',
  })
  @ApiParam({ name: 'transactionId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Detalle de la entrega' })
  @ApiResponse({ status: 404, description: 'Entrega no encontrada' })
  async findByTransactionId(
    @Param('transactionId', new ParseUUIDPipe()) transactionId: string,
  ) {
    const result =
      await this.getDeliveryByTransactionIdUseCase.execute(transactionId);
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