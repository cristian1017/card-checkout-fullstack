import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import * as mockReact from "react";
import { App } from "../../src/App";
import productsReducer from "../../src/features/products/productsSlice";
import checkoutReducer, {
  resetCheckoutFlow,
  setPaymentResult,
  setPendingTransaction,
  setStep,
} from "../../src/features/checkout/checkoutSlice";
import {
  createPendingTransactionApi,
  fetchProductByIdApi,
  fetchProductsApi,
  fetchTransactionStatusApi,
  payTransactionApi,
} from "../../src/services/checkoutApi";
import { tokenizeCardInSandbox } from "../../src/services/cardTokenizer";
import type { ProductItem } from "../../src/features/products/ProductPage";
import type {
  CreateTransactionResponse,
  PayTransactionResponse,
} from "../../src/services/checkoutApi";

jest.mock("../../src/services/checkoutApi", () => ({
  createPendingTransactionApi: jest.fn(),
  fetchProductByIdApi: jest.fn(),
  fetchProductsApi: jest.fn(),
  fetchTransactionStatusApi: jest.fn(),
  payTransactionApi: jest.fn(),
}));

jest.mock("../../src/services/cardTokenizer", () => ({
  tokenizeCardInSandbox: jest.fn(),
}));

jest.mock("../../src/features/products/ProductPage", () => {
  return {
    ProductPage: ({
      products,
      isLoading,
      errorMessage,
      onQuantityChange,
      onPayWithCreditCard,
    }: {
      products: ProductItem[];
      isLoading: boolean;
      errorMessage: string | null;
      onQuantityChange: (id: string, quantity: number) => void;
      onPayWithCreditCard: (product: ProductItem) => void;
    }) =>
      mockReact.createElement(
        "main",
        null,
        isLoading && mockReact.createElement("p", null, "Loading catalogue"),
        errorMessage && mockReact.createElement("p", null, errorMessage),
        products.map((product) =>
          mockReact.createElement(
            "section",
            { key: product.id },
            mockReact.createElement("span", null, product.name),
            mockReact.createElement(
              "button",
              {
                onClick: () => onQuantityChange(product.id, 3),
                type: "button",
              },
              `Set quantity ${product.id}`,
            ),
            mockReact.createElement(
              "button",
              {
                onClick: () => onPayWithCreditCard(product),
                type: "button",
              },
              `Buy ${product.id}`,
            ),
          ),
        ),
      ),
  };
});

jest.mock("../../src/features/checkout/CheckoutModal", () => {
  const cardDraft = {
    number: "4111 1111 1111 1111",
    cardHolder: "Taylor Sample",
    expMonth: "12",
    expYear: "2030",
    cvc: "123",
    installments: 2,
  };

  return {
    CheckoutModal: ({
      isOpen,
      isSubmitting,
      serverError,
      onClose,
      onSubmitCheckout,
    }: {
      isOpen: boolean;
      isSubmitting: boolean;
      serverError: string | null;
      onClose: () => void;
      onSubmitCheckout: (payload: {
        customer: { fullName: string; email: string; phone: string };
        delivery: {
          address: string;
          city: string;
          department: string;
          postalCode: string;
        };
        cardDraft: typeof cardDraft;
      }) => void;
    }) =>
      isOpen
        ? mockReact.createElement(
            "div",
            null,
            mockReact.createElement("p", null, isSubmitting ? "Submitting" : "Checkout form"),
            serverError && mockReact.createElement("p", null, serverError),
            mockReact.createElement(
              "button",
              { onClick: onClose, type: "button" },
              "Close checkout",
            ),
            mockReact.createElement(
              "button",
              {
                onClick: () =>
                  onSubmitCheckout({
                    customer: {
                      fullName: "Taylor Sample",
                      email: "taylor@example.com",
                      phone: "3001234567",
                    },
                    delivery: {
                      address: "Main Street 1",
                      city: "Bogota",
                      department: "Cundinamarca",
                      postalCode: "110111",
                    },
                    cardDraft,
                  }),
                type: "button",
              },
              "Submit checkout",
            ),
            mockReact.createElement(
              "button",
              {
                onClick: () =>
                  onSubmitCheckout({
                    customer: {
                      fullName: "Taylor Sample",
                      email: "taylor@example.com",
                      phone: "3001234567",
                    },
                    delivery: {
                      address: "Main Street 1",
                      city: "Bogota",
                      department: "Cundinamarca",
                      postalCode: "110111",
                    },
                    cardDraft: {
                      number: "",
                      cardHolder: "",
                      expMonth: "",
                      expYear: "",
                      cvc: "",
                      installments: 1,
                    },
                  }),
                type: "button",
              },
              "Submit without card",
            ),
          )
        : null,
  };
});

jest.mock("../../src/features/checkout/PaymentSummaryBackdrop", () => {
  return {
    PaymentSummaryBackdrop: ({
      isOpen,
      productName,
      isProcessing,
      errorMessage,
      onBackToForm,
      onConfirmAndPay,
    }: {
      isOpen: boolean;
      productName: string;
      isProcessing: boolean;
      errorMessage: string | null;
      onBackToForm: () => void;
      onConfirmAndPay: () => void;
    }) =>
      isOpen
        ? mockReact.createElement(
            "div",
            null,
            mockReact.createElement("p", null, productName),
            isProcessing && mockReact.createElement("p", null, "Processing"),
            errorMessage && mockReact.createElement("p", null, errorMessage),
            mockReact.createElement(
              "button",
              { onClick: onBackToForm, type: "button" },
              "Back to form",
            ),
            mockReact.createElement(
              "button",
              { onClick: onConfirmAndPay, type: "button" },
              "Confirm payment",
            ),
          )
        : null,
  };
});

jest.mock("../../src/features/checkout/TransactionResultView", () => {
  return {
    TransactionResultView: ({
      result,
      errorFallback,
      onRetryPayment,
      onBackToStore,
    }: {
      result: PayTransactionResponse | null;
      errorFallback: string | null;
      onRetryPayment: () => void;
      onBackToStore: () => void;
    }) =>
      mockReact.createElement(
        "div",
        null,
        mockReact.createElement("p", null, result?.status ?? errorFallback ?? "No result"),
        mockReact.createElement(
          "button",
          { onClick: onRetryPayment, type: "button" },
          "Retry payment",
        ),
        mockReact.createElement(
          "button",
          { onClick: onBackToStore, type: "button" },
          "Back to store",
        ),
      ),
  };
});

const product: ProductItem = {
  id: "product-1",
  name: "Test product",
  description: "For App tests",
  priceInCents: 100000,
  stock: 8,
  imageUrl: "/product.jpg",
};

const pendingTransaction: CreateTransactionResponse = {
  transactionId: "tx-1",
  reference: "ref-1",
  status: "PENDING",
  productAmountInCents: 100000,
  baseFeeInCents: 5000,
  deliveryFeeInCents: 10000,
  totalAmountInCents: 115000,
  productId: product.id,
  quantity: 1,
};

const paymentResult: PayTransactionResponse = {
  transactionId: "tx-1",
  reference: "ref-1",
  status: "APPROVED",
  gatewayTransactionId: "gateway-1",
  deliveryStatus: "ASSIGNED",
  updatedStock: 7,
  cardBrand: "Visa",
  cardLastFour: "1111",
};

const api = {
  createPendingTransaction: jest.mocked(createPendingTransactionApi),
  fetchProductById: jest.mocked(fetchProductByIdApi),
  fetchProducts: jest.mocked(fetchProductsApi),
  fetchTransactionStatus: jest.mocked(fetchTransactionStatusApi),
  payTransaction: jest.mocked(payTransactionApi),
  tokenizeCard: jest.mocked(tokenizeCardInSandbox),
};

function createStore() {
  const store = configureStore({
    reducer: {
      products: productsReducer,
      checkout: checkoutReducer,
    },
  });
  store.dispatch(resetCheckoutFlow());
  return store;
}

function renderApp(store = createStore()) {
  return {
    store,
    ...render(
      <Provider store={store}>
        <App />
      </Provider>,
    ),
  };
}

describe("checkout flow integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    api.fetchProducts.mockResolvedValue([product]);
    api.fetchProductById.mockResolvedValue(product);
    api.fetchTransactionStatus.mockResolvedValue({
      id: pendingTransaction.transactionId,
      reference: pendingTransaction.reference,
      status: "PENDING",
    });
    api.createPendingTransaction.mockResolvedValue(pendingTransaction);
    api.tokenizeCard.mockResolvedValue({
      token: "card-token",
      brand: "Visa",
      lastFour: "1111",
    });
    api.payTransaction.mockResolvedValue(paymentResult);
  });

  afterEach(() => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  });

  it("loads products, stores per-product quantity, opens and closes checkout", async () => {
    const { store } = renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Set quantity product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));

    expect(await screen.findByText("Checkout form")).toBeVisible();
    expect(store.getState().checkout.quantity).toBe(3);
    expect(store.getState().products.selectedProductId).toBe(product.id);
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Close checkout" }));
    await waitFor(() => expect(document.body.style.overflow).toBe(""));
    expect(store.getState().checkout.step).toBe(1);
  });

  it("shows loading state and then displays product load errors", async () => {
    let rejectLoad!: (reason: Error) => void;
    api.fetchProducts.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectLoad = reject;
      }),
    );
    renderApp();

    expect(screen.getByText("Loading catalogue")).toBeVisible();
    rejectLoad(new Error("Catalog unavailable"));

    expect(await screen.findByText("Catalog unavailable")).toBeVisible();
  });

  it("does not start checkout when the catalogue has no active product", async () => {
    api.fetchProducts.mockResolvedValue([]);
    const store = createStore();
    store.dispatch(setStep(2));
    renderApp(store);

    fireEvent.click(await screen.findByRole("button", { name: "Submit checkout" }));

    expect(api.createPendingTransaction).not.toHaveBeenCalled();
    expect(store.getState().checkout.step).toBe(2);
  });

  it("creates a pending transaction and reuses it when submitting the same checkout", async () => {
    const { store } = renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit checkout" }));

    expect(await screen.findByText(product.name)).toBeVisible();
    await waitFor(() =>
      expect(store.getState().checkout.pendingTransaction).toEqual(
        pendingTransaction,
      ),
    );
    expect(store.getState().checkout.step).toBe(3);
    expect(api.createPendingTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ productId: product.id, quantity: 1 }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Back to form" }));
    fireEvent.click(await screen.findByRole("button", { name: "Submit checkout" }));
    await screen.findByRole("button", { name: "Confirm payment" });

    expect(api.createPendingTransaction).toHaveBeenCalledTimes(1);
    expect(store.getState().checkout.step).toBe(3);
    expect(api.fetchTransactionStatus).toHaveBeenCalledWith(
      pendingTransaction.transactionId,
    );
  });

  it.each([
    [new Error("Transaction unavailable"), "Transaction unavailable"],
    ["unexpected failure", "No se pudo iniciar la transacción"],
  ])("shows a transaction creation error: %s", async (failure, message) => {
    api.createPendingTransaction.mockRejectedValue(failure);
    renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit checkout" }));

    expect(await screen.findByText(message)).toBeVisible();
    expect(screen.getByText("Checkout form")).toBeVisible();
  });

  it("syncs a completed transaction status into the result screen", async () => {
    api.fetchTransactionStatus.mockResolvedValue({
      id: "tx-1",
      reference: "ref-1",
      status: "DECLINED",
    });
    const store = createStore();
    store.dispatch(setPendingTransaction(pendingTransaction));
    const { store: renderedStore } = renderApp(store);

    expect(await screen.findByText("DECLINED")).toBeVisible();
    expect(renderedStore.getState().checkout.result).toMatchObject({
      status: "DECLINED",
      deliveryStatus: "CANCELLED",
      cardBrand: null,
    });
    expect(document.body.style.overflow).toBe("");
  });

  it("keeps the summary available if transaction status synchronization fails", async () => {
    api.fetchTransactionStatus.mockRejectedValue(new Error("Status offline"));
    const store = createStore();
    store.dispatch(setPendingTransaction(pendingTransaction));
    store.dispatch(setStep(3));
    renderApp(store);

    expect(
      await screen.findByRole("button", { name: "Confirm payment" }),
    ).toBeVisible();
    await waitFor(() => expect(api.fetchTransactionStatus).toHaveBeenCalled());
    expect(store.getState().checkout.result).toBeNull();
  });

  it("does not apply a status response after the app unmounts", async () => {
    let resolveStatus!: (status: {
      id: string;
      reference: string;
      status: string;
    }) => void;
    api.fetchTransactionStatus.mockReturnValue(
      new Promise((resolve) => {
        resolveStatus = resolve;
      }),
    );
    const store = createStore();
    store.dispatch(setPendingTransaction(pendingTransaction));
    const { unmount } = renderApp(store);
    await screen.findByRole("button", { name: "Confirm payment" });
    unmount();

    await act(async () => {
      resolveStatus({ id: "tx-1", reference: "ref-1", status: "APPROVED" });
      await Promise.resolve();
    });

    expect(store.getState().checkout.result).toBeNull();
  });

  it("tokenizes, pays, updates stock, and renders the result", async () => {
    const { store } = renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit checkout" }));
    await screen.findByRole("button", { name: "Confirm payment" });
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));

    expect(await screen.findByText("APPROVED")).toBeVisible();
    expect(api.tokenizeCard).toHaveBeenCalledWith(
      expect.objectContaining({
        number: "4111 1111 1111 1111",
        cardHolder: "Taylor Sample",
      }),
    );
    expect(api.payTransaction).toHaveBeenCalledWith("tx-1", {
      cardToken: "card-token",
      installments: 2,
    });
    expect(store.getState().products.items[0].stock).toBe(7);
    expect(store.getState().checkout.isProcessing).toBe(false);
  });

  it("does not update stock when the payment response omits it", async () => {
    api.payTransaction.mockResolvedValueOnce({
      ...paymentResult,
      updatedStock: null,
    });
    const { store } = renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit checkout" }));
    await screen.findByRole("button", { name: "Confirm payment" });
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));

    expect(await screen.findByText("APPROVED")).toBeVisible();
    expect(store.getState().products.items[0].stock).toBe(product.stock);
  });

  it("requires card details before confirming payment", async () => {
    renderApp();
    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit without card" }));
    await screen.findByRole("button", { name: "Confirm payment" });
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));

    expect(
      await screen.findByText(
        "Por seguridad, vuelve al paso anterior para ingresar nuevamente los datos de la tarjeta.",
      ),
    ).toBeVisible();
    expect(api.tokenizeCard).not.toHaveBeenCalled();
  });

  it("handles payment errors and always clears the processing state", async () => {
    api.tokenizeCard.mockRejectedValueOnce(new Error("Tokenization failed"));
    const { store } = renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit checkout" }));
    await screen.findByRole("button", { name: "Confirm payment" });
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));

    expect(await screen.findByText("Tokenization failed")).toBeVisible();
    expect(store.getState().checkout.isProcessing).toBe(false);
    expect(api.payTransaction).not.toHaveBeenCalled();
  });

  it("uses the generic payment error for non-Error failures and permits retry", async () => {
    api.payTransaction.mockRejectedValue("failure");
    renderApp();

    await screen.findByText(product.name);
    fireEvent.click(screen.getByRole("button", { name: "Buy product-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit checkout" }));
    await screen.findByRole("button", { name: "Confirm payment" });
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));

    expect(await screen.findByText("Error al procesar el pago")).toBeVisible();
    expect(screen.getAllByText(product.name)).toHaveLength(2);
  });

  it("supports a summary without a pending transaction and a back-to-form action", async () => {
    const store = createStore();
    store.dispatch(setStep(3));
    renderApp(store);

    expect(
      await screen.findByRole("button", { name: "Confirm payment" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));
    expect(api.tokenizeCard).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Back to form" }));
    expect(store.getState().checkout.step).toBe(2);
    expect(screen.getByText("Checkout form")).toBeVisible();
  });

  it("allows retrying payment from the result view", async () => {
    const store = createStore();
    store.dispatch(setPendingTransaction(pendingTransaction));
    store.dispatch(setPaymentResult(paymentResult));
    renderApp(store);

    await waitFor(() =>
      expect(store.getState().products.items).toHaveLength(1),
    );
    expect(screen.getByText("APPROVED")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Retry payment" }));
    expect(store.getState().checkout.step).toBe(3);
  });

  it("returns from the result view and refreshes the active product", async () => {
    const store = createStore();
    store.dispatch(setPendingTransaction(pendingTransaction));
    store.dispatch(setPaymentResult(paymentResult));
    renderApp(store);

    await waitFor(() =>
      expect(store.getState().products.items).toHaveLength(1),
    );
    fireEvent.click(screen.getByRole("button", { name: "Back to store" }));
    await waitFor(() =>
      expect(api.fetchProductById).toHaveBeenCalledWith(product.id),
    );
    await waitFor(() => expect(store.getState().checkout.step).toBe(1));
  });

  it("reloads the catalogue on return when there is no active product", async () => {
    api.fetchProducts.mockResolvedValue([]);
    const store = createStore();
    store.dispatch(setPaymentResult(paymentResult));
    renderApp(store);

    fireEvent.click(screen.getByRole("button", { name: "Back to store" }));
    await waitFor(() => expect(api.fetchProducts).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(store.getState().checkout.step).toBe(1));
  });
});
