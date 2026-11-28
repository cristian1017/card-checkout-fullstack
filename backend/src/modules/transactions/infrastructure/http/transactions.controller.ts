import {
  Body,
  Controller,
  Get,
  HttpException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { mapDomainErrorToHttpStatus } from '../../../../shared/rop/rop.helper';
import { CreatePendingTransactionUseCase } from '../../application/use-cases/create-pending-transaction.use-case';
import { GetTransactionByIdUseCase } from '../../application/use-cases/get-transaction-by-id.use-case';
import { PayTransactionUseCase } from '../../application/use-cases/pay-transaction.use-case';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { PayTransactionDto } from './dto/pay-transaction.dto';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createPendingTransactionUseCase: CreatePendingTransactionUseCase,
    private readonly payTransactionUseCase: PayTransactionUseCase,
    private readonly getTransactionByIdUseCase: GetTransactionByIdUseCase,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Crear transacción en estado PENDING',
    description:
      'Valida stock, crea o actualiza el cliente, crea la entrega en PENDING_PAYMENT y calcula producto + tarifa base + envío en centavos COP.',
  })
  @ApiCreatedResponse({ description: 'Transacción PENDING creada' })
  @ApiBadRequestResponse({ description: 'Payload inválido' })
  @ApiNotFoundResponse({ description: 'Producto no encontrado' })
  @ApiConflictResponse({ description: 'Stock insuficiente' })
  async create(@Body() dto: CreateTransactionDto) {
    const result = await this.createPendingTransactionUseCase.execute(dto);
    if (result.isErr()) {
      throw new HttpException(
        { code: result.error.code, message: result.error.message },
        mapDomainErrorToHttpStatus(result.error.code),
      );
    }
    return result.value;
  }

  @Post(':id/pay')
  @ApiOperation({
    summary: 'Procesar pago de una transacción PENDING en Sandbox',
    description:
      'Ejecuta el cobro en Sandbox, actualiza el estado de la transacción y liquida de forma atómica el stock y la entrega.',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiOkResponse({ description: 'Resultado del procesamiento de pago' })
  @ApiBadRequestResponse({ description: 'UUID o datos de pago inválidos' })
  @ApiNotFoundResponse({ description: 'Transacción o cliente no encontrado' })
  @ApiConflictResponse({
    description: 'Transacción ya procesada o sin stock disponible',
  })
  async pay(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: PayTransactionDto,
  ) {
    const result = await this.payTransactionUseCase.execute({
      transactionId: id,
      cardToken: dto.cardToken,
      installments: dto.installments,
      acceptanceToken: dto.acceptanceToken,
    });
    if (result.isErr()) {
      throw new HttpException(
        { code: result.error.code, message: result.error.message },
        mapDomainErrorToHttpStatus(result.error.code),
      );
    }
    return result.value;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar estado y detalle de una transacción' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiOkResponse({ description: 'Detalle de la transacción' })
  @ApiBadRequestResponse({ description: 'UUID inválido' })
  @ApiNotFoundResponse({ description: 'Transacción no encontrada' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.getTransactionByIdUseCase.execute(id);
    if (result.isErr()) {
      throw new HttpException(
        { code: result.error.code, message: result.error.message },
        mapDomainErrorToHttpStatus(result.error.code),
      );
    }
    return result.value;
  }
}