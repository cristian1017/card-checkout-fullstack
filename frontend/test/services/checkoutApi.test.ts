import {
  createPendingTransactionApi,
  fetchProductByIdApi,
  fetchProductsApi,
  fetchTransactionStatusApi,
  payTransactionApi,
} from "../../src/services/checkoutApi";
import type { CustomerInput, DeliveryInput } from "../../src/interfaces/checkout";

jest.mock("../../src/config/runtimeEnv", () => ({
  runtimeEnv: { VITE_API_BASE_URL: "" },
}));

const API_BASE_URL = "http://localhost:3000/api/v1";
const fetchMock = jest.fn();
let originalFetchDescriptor: PropertyDescriptor | undefined;

function response(body: unknown, ok = true) {
  return {
    ok,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

function rejectedJsonResponse() {
  return {
    ok: false,
    json: jest.fn().mockRejectedValue(new Error("invalid json")),
  } as unknown as Response;
}

const customer: CustomerInput = {
  fullName: "Ana Pérez",
  email: "ana@example.com",
  phone: "3001234567",
};

const delivery: DeliveryInput = {
  address: "Calle 10 # 20-30",
  city: "Medellín",
  department: "Antioquia",
  postalCode: "050021",
};

beforeEach(() => {
  jest.clearAllMocks();
  originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, "fetch");
  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    writable: true,
    value: fetchMock,
  });
});

afterEach(() => {
  if (originalFetchDescriptor) {
    Object.defineProperty(globalThis, "fetch", originalFetchDescriptor);
  } else {
    Reflect.deleteProperty(globalThis, "fetch");
  }
});

describe("fetchProductsApi", () => {
  it("fetches and returns the product list", async () => {
    const products = [{ id: "product-1", name: "Auriculares" }];
    fetchMock.mockResolvedValue(response(products));

    await expect(fetchProductsApi()).resolves.toEqual(products);
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/products`);
  });

  it("throws when the product request fails", async () => {
    fetchMock.mockResolvedValue(response({}, false));

    await expect(fetchProductsApi()).rejects.toThrow(
      "No se pudieron cargar los productos",
    );
  });
});

describe("fetchProductByIdApi", () => {
  it("fetches a product by id", async () => {
    const product = { id: "product-1", name: "Auriculares" };
    fetchMock.mockResolvedValue(response(product));

    await expect(fetchProductByIdApi("product-1")).resolves.toEqual(product);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/products/product-1`,
    );
  });

  it("throws when the product request fails", async () => {
    fetchMock.mockResolvedValue(response({}, false));

    await expect(fetchProductByIdApi("missing")).rejects.toThrow(
      "No se pudo cargar el producto",
    );
  });
});

describe("createPendingTransactionApi", () => {
  const payload = {
    productId: "product-1",
    quantity: 2,
    customer,
    delivery,
  };

  it("posts checkout data and normalizes nested amount values", async () => {
    fetchMock.mockResolvedValue(
      response({
        transactionId: "transaction-1",
        reference: "CHK-TEST",
        status: "PENDING",
        amounts: {
          productAmountInCents: "500000",
          baseFeeInCents: "200000",
          deliveryFeeInCents: "500000",
          totalAmountInCents: "1200000",
        },
      }),
    );

    await expect(createPendingTransactionApi(payload)).resolves.toEqual({
      transactionId: "transaction-1",
      reference: "CHK-TEST",
      status: "PENDING",
      productId: "product-1",
      quantity: 2,
      productAmountInCents: 500000,
      baseFeeInCents: 200000,
      deliveryFeeInCents: 500000,
      totalAmountInCents: 1200000,
    });
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  });

  it("supports top-level amounts and defaults missing response fields", async () => {
    fetchMock.mockResolvedValue(
      response({
        id: "transaction-2",
        amounts: undefined,
        productAmountInCents: "100000",
        baseFeeInCents: 20000,
        deliveryFeeInCents: 30000,
      }),
    );

    await expect(createPendingTransactionApi(payload)).resolves.toEqual({
      transactionId: "transaction-2",
      reference: "",
      status: "PENDING",
      productId: "product-1",
      quantity: 2,
      productAmountInCents: 100000,
      baseFeeInCents: 20000,
      deliveryFeeInCents: 30000,
      totalAmountInCents: 150000,
    });
  });

  it("defaults missing amounts and transaction identifiers", async () => {
    fetchMock.mockResolvedValue(response({}));

    await expect(createPendingTransactionApi(payload)).resolves.toEqual({
      transactionId: "",
      reference: "",
      status: "PENDING",
      productId: "product-1",
      quantity: 2,
      productAmountInCents: 0,
      baseFeeInCents: 0,
      deliveryFeeInCents: 0,
      totalAmountInCents: 0,
    });
  });

  it("throws a server message when transaction creation fails", async () => {
    fetchMock.mockResolvedValue(response({ message: "Stock agotado" }, false));

    await expect(createPendingTransactionApi(payload)).rejects.toThrow(
      "Stock agotado",
    );
  });

  it("uses the default error when the error body cannot be parsed", async () => {
    fetchMock.mockResolvedValue(rejectedJsonResponse());

    await expect(createPendingTransactionApi(payload)).rejects.toThrow(
      "No se pudo crear la transacción pendiente",
    );
  });
});

describe("payTransactionApi", () => {
  const payload = { cardToken: "tok_test_123", installments: 3 };

  it("posts payment data and returns the response", async () => {
    const payment = {
      transactionId: "transaction-1",
      reference: "CHK-TEST",
      status: "APPROVED",
    };
    fetchMock.mockResolvedValue(response(payment));

    await expect(payTransactionApi("transaction-1", payload))
      .resolves.toEqual(payment);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/transactions/transaction-1/pay`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
  });

  it("throws the server payment error", async () => {
    fetchMock.mockResolvedValue(response({ message: "Pago rechazado" }, false));

    await expect(payTransactionApi("transaction-1", payload)).rejects.toThrow(
      "Pago rechazado",
    );
  });

  it("uses a default payment error when the response body is invalid", async () => {
    fetchMock.mockResolvedValue(rejectedJsonResponse());

    await expect(payTransactionApi("transaction-1", payload)).rejects.toThrow(
      "Error al procesar el pago",
    );
  });
});

describe("fetchTransactionStatusApi", () => {
  it("fetches the transaction status", async () => {
    const status = {
      id: "transaction-1",
      reference: "CHK-TEST",
      status: "APPROVED",
    };
    fetchMock.mockResolvedValue(response(status));

    await expect(fetchTransactionStatusApi("transaction-1"))
      .resolves.toEqual(status);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/transactions/transaction-1`,
    );
  });

  it("throws when status lookup fails", async () => {
    fetchMock.mockResolvedValue(response({}, false));

    await expect(fetchTransactionStatusApi("transaction-1")).rejects.toThrow(
      "No se pudo consultar el estado de la transacción",
    );
  });
});
