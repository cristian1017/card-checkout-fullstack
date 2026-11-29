import {
  Controller,
  Get,
  HttpException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { mapDomainErrorToHttpStatus } from '../../../../shared/rop/rop.helper';
import { GetDeliveryByTransactionIdUseCase } from '../../application/use-cases/get-delivery-by-transaction-id.use-case';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DeliveryResponseDto } from './dto/delivery-response.dto';

@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(
    private readonly getDeliveryByTransactionIdUseCase: GetDeliveryByTransactionIdUseCase,
  ) {}

  @Get(':transactionId')
  @ApiOperation({
    summary: 'Consultar entrega por ID de transacción',
    description:
      'Obtiene los datos de envío y el estado actual de la entrega asociada a una transacción específica.',
  })
  @ApiParam({
    name: 'transactionId',
    type: 'string',
    format: 'uuid',
    description: 'UUID de la transacción asociada a la entrega',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiOkResponse({
    description: 'Entrega encontrada para la transacción indicada',
    type: DeliveryResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El parámetro transactionId no tiene un formato UUID válido',
  })
  @ApiNotFoundResponse({
    description: 'No existe una entrega asociada a la transacción consultada',
  })
  @ApiResponse({
    status: 502,
    description: 'Error al consultar la persistencia de entregas',
  })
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
    return DeliveryResponseDto.fromDomain(result.value);
  }
}
