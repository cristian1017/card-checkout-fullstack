import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SandboxCardGateway } from './sandbox-card.gateway';

describe('SandboxCardGateway', () => {
  let gateway: SandboxCardGateway;
  let fetchMock: jest.Mock<typeof fetch>;
  let configService: {
    get: jest.Mock<(key: string, defaultValue?: unknown) => unknown>;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    configService = {
      get: jest.fn<(key: string, defaultValue?: unknown) => unknown>(),
    };
    configService.get.mockImplementation(
      (key: string) =>
        ({
          PAYMENT_SANDBOX_URL: 'https://sandbox.test',
          PAYMENT_PUBLIC_KEY: 'pub-key',
          PAYMENT_PRIVATE_KEY: 'priv-key',
          PAYMENT_INTEGRITY_SECRET: 'integrity-secret',
        })[key],
    );
    fetchMock = jest.fn<typeof fetch>();
    jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SandboxCardGateway,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();
    gateway = module.get(SandboxCardGateway);
  });

  afterEach(() => jest.restoreAllMocks());

  it('returns ERROR when configuration is incomplete', async () => {
    configService.get.mockReturnValue(undefined);

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-1',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-1',
        installments: 1,
      }),
    ).resolves.toEqual({
      status: 'ERROR',
      gatewayTransactionId: null,
      message: 'Configuración de pasarela Sandbox incompleta',
    });
  });

  it('uses a provided acceptance token and returns APPROVED', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              id: 'gateway-1',
              status: 'APPROVED',
              status_message: 'Approved',
              payment_method: { extra: { brand: 'visa', last_four: '4242' } },
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              id: 'gateway-1',
              status: 'APPROVED',
              status_message: 'Approved',
              payment_method: { extra: { brand: 'visa', last_four: '4242' } },
            },
          }),
          { status: 200 },
        ),
      );

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-1',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-1',
        installments: 1,
        acceptanceToken: 'acceptance-1',
      }),
    ).resolves.toMatchObject({
      status: 'APPROVED',
      gatewayTransactionId: 'gateway-1',
      cardBrand: 'visa',
      cardLastFour: '4242',
    });
  });

  it('fetches the acceptance token when not provided', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              presigned_acceptance: { acceptance_token: 'acceptance-2' },
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { id: 'gateway-2', status: 'DECLINED' },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { id: 'gateway-2', status: 'DECLINED' },
          }),
          { status: 200 },
        ),
      );

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-2',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-2',
        installments: 1,
      }),
    ).resolves.toMatchObject({
      status: 'DECLINED',
      gatewayTransactionId: 'gateway-2',
    });
  });

  it('returns ERROR when merchant lookup fails', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-3',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-3',
        installments: 1,
      }),
    ).resolves.toMatchObject({
      status: 'ERROR',
      gatewayTransactionId: null,
    });
  });

  it('returns ERROR when transaction creation fails', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              presigned_acceptance: { acceptance_token: 'acceptance-1' },
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { status_message: 'Rejected' },
          }),
          { status: 422 },
        ),
      );

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-4',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-4',
        installments: 1,
      }),
    ).resolves.toMatchObject({
      status: 'ERROR',
      gatewayTransactionId: null,
      message: 'Rejected',
    });
  });

  it('returns ERROR status for unexpected gateway errors', async () => {
    fetchMock.mockRejectedValue(new Error('network unavailable'));

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-5',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-5',
        installments: 1,
        acceptanceToken: 'acceptance-1',
      }),
    ).resolves.toMatchObject({
      status: 'ERROR',
      gatewayTransactionId: null,
      message: 'Error de comunicación con la pasarela Sandbox',
    });
  });

  it('normalizes unknown gateway status and detail lookup fallback', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { id: 'gateway-6', status: 'UNKNOWN' },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response('', { status: 500 }));

    await expect(
      gateway.chargeWithCard({
        reference: 'CHK-6',
        amountInCents: 950000,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok-6',
        installments: 1,
        acceptanceToken: 'acceptance-1',
      }),
    ).resolves.toMatchObject({
      status: 'ERROR',
      gatewayTransactionId: 'gateway-6',
    });
  });
});
