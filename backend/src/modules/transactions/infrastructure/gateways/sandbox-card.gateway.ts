import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import type { TransactionStatus } from '../../domain/entities/transaction.entity';
import type {
  ChargeCardInput,
  ChargeCardResult,
  PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port';

interface GatewayTransactionPayload {
  data?: {
    id?: string | number;
    status?: string;
    status_message?: string;
    payment_method?: {
      type?: string;
      installments?: number;
      extra?: {
        brand?: string;
        last_four?: string;
      };
    };
  };
}

interface MerchantPayload {
  data?: {
    presigned_acceptance?: {
      acceptance_token?: string;
    };
  };
}

const DEFAULT_POLL_INTERVAL_MS = 2000;
const DEFAULT_MAX_POLL_ATTEMPTS = 3;

@Injectable()
export class SandboxCardGateway implements PaymentGatewayPort {
  private readonly logger = new Logger(SandboxCardGateway.name);

  constructor(private readonly configService: ConfigService) {}

  private buildIntegritySignature(params: {
    reference: string;
    amountInCents: number;
    currency: string;
    integritySecret: string;
  }): string {
    const raw = `${params.reference}${params.amountInCents}${params.currency}${params.integritySecret}`;
    return createHash('sha256').update(raw).digest('hex');
  }

  private normalizeStatus(
    rawStatus?: string,
  ): Exclude<TransactionStatus, 'PENDING'> {
    if (rawStatus === 'APPROVED') {
      return 'APPROVED';
    }
    if (rawStatus === 'DECLINED') {
      return 'DECLINED';
    }
    return 'ERROR';
  }

  private wait(ms: number): Promise<void> {
    return new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  private async fetchTransactionDetail(params: {
    baseUrl: string;
    publicKey: string;
    gatewayTxId: string;
    fallbackPayload: GatewayTransactionPayload;
  }): Promise<GatewayTransactionPayload> {
    const response = await fetch(
      `${params.baseUrl}/transactions/${params.gatewayTxId}`,
      {
        headers: {
          Authorization: `Bearer ${params.publicKey}`,
        },
      },
    );

    if (!response.ok) {
      return params.fallbackPayload;
    }

    return (await response.json()) as GatewayTransactionPayload;
  }

  private async pollTransactionUntilSettled(params: {
    baseUrl: string;
    publicKey: string;
    gatewayTxId: string;
    reference: string;
    initialPayload: GatewayTransactionPayload;
    pollIntervalMs?: number;
    maxAttempts?: number;
  }): Promise<{
    payload: GatewayTransactionPayload;
    rawStatus: string | undefined;
    remainedPending: boolean;
  }> {
    const pollIntervalMs = params.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    const maxAttempts = params.maxAttempts ?? DEFAULT_MAX_POLL_ATTEMPTS;

    let currentPayload = await this.fetchTransactionDetail({
      baseUrl: params.baseUrl,
      publicKey: params.publicKey,
      gatewayTxId: params.gatewayTxId,
      fallbackPayload: params.initialPayload,
    });

    let currentRawStatus =
      currentPayload.data?.status ?? params.initialPayload.data?.status;

    for (
      let attempt = 1;
      currentRawStatus === 'PENDING' && attempt <= maxAttempts;
      attempt++
    ) {
      this.logger.log(
        `Sandbox tx ${params.gatewayTxId} still PENDING for ref ${params.reference}. Poll ${attempt}/${maxAttempts} in ${pollIntervalMs}ms`,
      );
      await this.wait(pollIntervalMs);

      currentPayload = await this.fetchTransactionDetail({
        baseUrl: params.baseUrl,
        publicKey: params.publicKey,
        gatewayTxId: params.gatewayTxId,
        fallbackPayload: currentPayload,
      });
      currentRawStatus = currentPayload.data?.status ?? currentRawStatus;
    }

    return {
      payload: currentPayload,
      rawStatus: currentRawStatus,
      remainedPending: currentRawStatus === 'PENDING',
    };
  }

  private async resolveAcceptanceToken(
    baseUrl: string,
    publicKey: string,
    providedToken?: string,
  ): Promise<string | null> {
    if (providedToken && providedToken.trim().length > 0) {
      return providedToken.trim();
    }

    const response = await fetch(`${baseUrl}/merchants/${publicKey}`);
    if (!response.ok) {
      this.logger.warn(`Merchant lookup failed with HTTP ${response.status}`);
      return null;
    }

    const json = (await response.json()) as MerchantPayload;
    return json.data?.presigned_acceptance?.acceptance_token ?? null;
  }

  async chargeWithCard(input: ChargeCardInput): Promise<ChargeCardResult> {
    const baseUrl = this.configService.get<string>('PAYMENT_SANDBOX_URL');
    const publicKey = this.configService.get<string>('PAYMENT_PUBLIC_KEY');
    const privateKey = this.configService.get<string>('PAYMENT_PRIVATE_KEY');
    const integritySecret = this.configService.get<string>(
      'PAYMENT_INTEGRITY_SECRET',
    );

    if (!baseUrl || !publicKey || !privateKey || !integritySecret) {
      this.logger.error(
        `Missing sandbox payment configuration for reference ${input.reference}`,
      );
      return {
        status: 'ERROR',
        gatewayTransactionId: null,
        message: 'Configuración de pasarela Sandbox incompleta',
      };
    }

    const signature = this.buildIntegritySignature({
      reference: input.reference,
      amountInCents: input.amountInCents,
      currency: input.currency,
      integritySecret,
    });

    try {
      const acceptanceToken = await this.resolveAcceptanceToken(
        baseUrl,
        publicKey,
        input.acceptanceToken,
      );

      if (!acceptanceToken) {
        return {
          status: 'ERROR',
          gatewayTransactionId: null,
          message:
            'No se pudo obtener el token de aceptación de la pasarela Sandbox',
        };
      }

      const createResponse = await fetch(`${baseUrl}/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${privateKey}`,
        },
        body: JSON.stringify({
          amount_in_cents: input.amountInCents,
          currency: input.currency,
          customer_email: input.customerEmail,
          reference: input.reference,
          signature,
          acceptance_token: acceptanceToken,
          payment_method: {
            type: 'CARD',
            token: input.cardToken,
            installments: input.installments,
          },
        }),
      });

      const createdJson =
        (await createResponse.json()) as GatewayTransactionPayload;
      const gatewayTxId =
        createdJson.data?.id !== undefined && createdJson.data?.id !== null
          ? String(createdJson.data.id)
          : null;

      if (!createResponse.ok || !gatewayTxId) {
        this.logger.warn(
          `Sandbox transaction creation failed for ref ${input.reference} (HTTP ${createResponse.status})`,
        );
        return {
          status: 'ERROR',
          gatewayTransactionId: gatewayTxId,
          message:
            createdJson.data?.status_message ??
            'No fue posible crear la transacción en la pasarela Sandbox',
        };
      }

      const settled = await this.pollTransactionUntilSettled({
        baseUrl,
        publicKey,
        gatewayTxId,
        reference: input.reference,
        initialPayload: createdJson,
      });

      const finalStatus = this.normalizeStatus(settled.rawStatus);
      const extra =
        settled.payload.data?.payment_method?.extra ??
        createdJson.data?.payment_method?.extra;
      const statusMessage =
        settled.payload.data?.status_message ?? createdJson.data?.status_message;

      if (settled.remainedPending) {
        this.logger.warn(
          `Sandbox tx ${gatewayTxId} for ref ${input.reference} remained PENDING after polling; settling as ${finalStatus}`,
        );
      } else {
        this.logger.log(
          `Sandbox tx ${gatewayTxId} for ref ${input.reference} settled as ${finalStatus}`,
        );
      }

      return {
        status: finalStatus,
        gatewayTransactionId: gatewayTxId,
        cardBrand: extra?.brand ?? null,
        cardLastFour: extra?.last_four ?? null,
        message: statusMessage,
      };
    } catch (error) {
      this.logger.error(
        `Sandbox gateway error for ref ${input.reference}: ${
          error instanceof Error ? error.message : 'unexpected error'
        }`,
      );
      return {
        status: 'ERROR',
        gatewayTransactionId: null,
        message: 'Error de comunicación con la pasarela Sandbox',
      };
    }
  }
}