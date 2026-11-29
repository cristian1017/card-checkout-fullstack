import {
  tokenizeCardInSandbox,
  type TokenizeCardPayload,
} from "../../src/services/cardTokenizer";
import { runtimeEnv } from "../../src/config/runtimeEnv";

jest.mock("../../src/config/runtimeEnv", () => ({
  runtimeEnv: {
    VITE_API_BASE_URL: "",
    VITE_SANDBOX_GATEWAY_URL: "",
    VITE_PAYMENT_PUBLIC_KEY: "",
  },
}));

const fetchMock = jest.fn();
let originalFetchDescriptor: PropertyDescriptor | undefined;
const payload: TokenizeCardPayload = {
  number: "4242 4242 4242 4242",
  cvc: "123",
  expMonth: "6",
  expYear: "2028",
  cardHolder: "  Ana Pérez  ",
};

function response(body: unknown, ok = true) {
  return {
    ok,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

beforeEach(() => {
  jest.clearAllMocks();
  runtimeEnv.VITE_SANDBOX_GATEWAY_URL = "https://sandbox.example";
  runtimeEnv.VITE_PAYMENT_PUBLIC_KEY = "public-test-key";
  originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, "fetch");
  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    writable: true,
    value: fetchMock,
  });
});

afterEach(() => {
  runtimeEnv.VITE_SANDBOX_GATEWAY_URL = "";
  runtimeEnv.VITE_PAYMENT_PUBLIC_KEY = "";
  if (originalFetchDescriptor) {
    Object.defineProperty(globalThis, "fetch", originalFetchDescriptor);
  } else {
    Reflect.deleteProperty(globalThis, "fetch");
  }
});

describe("tokenizeCardInSandbox", () => {
  it("requires the Sandbox gateway URL", async () => {
    runtimeEnv.VITE_SANDBOX_GATEWAY_URL = "";

    await expect(tokenizeCardInSandbox(payload)).rejects.toThrow(
      "Falta configurar VITE_SANDBOX_GATEWAY_URL",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requires the payment public key", async () => {
    runtimeEnv.VITE_PAYMENT_PUBLIC_KEY = "";

    await expect(tokenizeCardInSandbox(payload)).rejects.toThrow(
      "Falta configurar VITE_PAYMENT_PUBLIC_KEY",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends normalized card details and returns token metadata", async () => {
    fetchMock.mockResolvedValue(
      response({
        data: {
          id: "tok_card_123",
          brand: "VISA",
          last_four: "4242",
        },
      }),
    );

    await expect(tokenizeCardInSandbox(payload)).resolves.toEqual({
      token: "tok_card_123",
      brand: "VISA",
      lastFour: "4242",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://sandbox.example/tokens/cards",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer public-test-key",
        },
        body: JSON.stringify({
          number: "4242424242424242",
          cvc: "123",
          exp_month: "06",
          exp_year: "28",
          card_holder: "Ana Pérez",
        }),
      },
    );
  });

  it("throws when the tokenization request fails", async () => {
    fetchMock.mockResolvedValue(response({}, false));

    await expect(tokenizeCardInSandbox(payload)).rejects.toThrow(
      "No fue posible tokenizar la tarjeta en Sandbox",
    );
  });

  it("throws when the response does not contain a token", async () => {
    fetchMock.mockResolvedValue(response({ data: { brand: "VISA" } }));

    await expect(tokenizeCardInSandbox(payload)).rejects.toThrow(
      "La respuesta de tokenización no incluyó un token válido",
    );
  });

  it("uses null brand and derives the last four digits when omitted", async () => {
    fetchMock.mockResolvedValue(response({ data: { id: "tok_card_456" } }));

    await expect(tokenizeCardInSandbox(payload)).resolves.toEqual({
      token: "tok_card_456",
      brand: null,
      lastFour: "4242",
    });
  });
});
