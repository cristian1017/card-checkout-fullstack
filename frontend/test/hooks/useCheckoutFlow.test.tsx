import { act, renderHook, waitFor } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import type { PropsWithChildren } from "react";
import { useCheckoutFlow } from "../../src/hooks/useCheckoutFlow";
import productsReducer from "../../src/features/products/productsSlice";
import checkoutReducer, {
  resetCheckoutFlow,
  setPaymentResult,
} from "../../src/features/checkout/checkoutSlice";
import type { ProductItem } from "../../src/interfaces/product";
import type {
  CardFormDraft,
  CreateTransactionResponse,
  CustomerInput,
  DeliveryInput,
  PayTransactionResponse,
} from "../../src/interfaces/checkout";
import {
  createPendingTransactionApi,
  fetchProductByIdApi,
  fetchProductsApi,
  fetchTransactionStatusApi,
  payTransactionApi,
} from "../../src/services/checkoutApi";
import { tokenizeCardInSandbox } from "../../src/services/cardTokenizer";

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

const product: ProductItem = {
  id: "product-1",
  name: "Test product",
  description: "Test description",
  priceInCents: 100000,
  stock: 5,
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
  updatedStock: 4,
  cardBrand: "VISA",
  cardLastFour: "1111",
};

const customer: CustomerInput = {
  fullName: "Taylor Sample",
  email: "taylor@example.com",
  phone: "3001234567",
};

const delivery: DeliveryInput = {
  address: "Main Street 1",
  city: "Bogota",
  department: "Cundinamarca",
  postalCode: "110111",
};

const checkoutPayload = {
  customer,
  delivery,
  cardDraft: {
    number: "4111 1111 1111 1111",
    cardHolder: "Taylor Sample",
    expMonth: "12",
    expYear: "2030",
    cvc: "123",
    installments: 2,
  } satisfies CardFormDraft,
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

async function renderFlow(store = createStore()) {
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  const hook = renderHook(() => useCheckoutFlow(), { wrapper });
  await waitFor(() =>
    expect(store.getState().products.isLoading).toBe(false),
  );
  return { ...hook, store };
}

describe("useCheckoutFlow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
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
      brand: "VISA",
      lastFour: "1111",
    });
    api.payTransaction.mockResolvedValue(paymentResult);
  });

  it("loads products and manages selected product quantity", async () => {
    const { result, store } = await renderFlow();

    expect(result.current.items).toEqual([product]);
    act(() => result.current.handlers.onQuantityChange(product.id, 3));

    expect(result.current.quantitiesByProductId[product.id]).toBe(3);
    act(() => result.current.handlers.onPayWithCreditCard(product));

    expect(store.getState().checkout.step).toBe(2);
    expect(store.getState().checkout.quantity).toBe(3);
  });

  it("creates a pending transaction and stores only card metadata", async () => {
    const { result, store } = await renderFlow();

    await act(async () => {
      await result.current.handlers.onSubmitCheckout(checkoutPayload);
    });

    expect(api.createPendingTransaction).toHaveBeenCalledWith({
      productId: product.id,
      quantity: 1,
      customer,
      delivery,
    });
    expect(store.getState().checkout.pendingTransaction).toEqual(
      pendingTransaction,
    );
    expect(store.getState().checkout.cardMeta).toEqual({
      brand: "VISA",
      lastFour: "1111",
      installments: 2,
    });
    expect(result.current.cardDraft).toEqual(checkoutPayload.cardDraft);
  });

  it("validates the card draft and avoids payment without a pending transaction", async () => {
    const { result, store } = await renderFlow();

    await act(async () => {
      await result.current.handlers.onConfirmAndPay();
    });
    expect(api.tokenizeCard).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.handlers.onSubmitCheckout({
        ...checkoutPayload,
        cardDraft: { ...checkoutPayload.cardDraft, number: "" },
      });
    });
    await act(async () => {
      await result.current.handlers.onConfirmAndPay();
    });

    expect(store.getState().checkout.errorMessage).toContain(
      "vuelve al paso anterior",
    );
    expect(api.tokenizeCard).not.toHaveBeenCalled();
  });

  it("tokenizes the card, pays the transaction, and updates product stock", async () => {
    const { result, store } = await renderFlow();
    await act(async () => {
      await result.current.handlers.onSubmitCheckout(checkoutPayload);
    });

    await act(async () => {
      await result.current.handlers.onConfirmAndPay();
    });

    expect(api.tokenizeCard).toHaveBeenCalledWith({
      number: checkoutPayload.cardDraft.number,
      cvc: checkoutPayload.cardDraft.cvc,
      expMonth: checkoutPayload.cardDraft.expMonth,
      expYear: checkoutPayload.cardDraft.expYear,
      cardHolder: checkoutPayload.cardDraft.cardHolder,
    });
    expect(api.payTransaction).toHaveBeenCalledWith("tx-1", {
      cardToken: "card-token",
      installments: 2,
    });
    expect(store.getState().products.items[0].stock).toBe(4);
    expect(store.getState().checkout.result).toEqual(paymentResult);
    expect(result.current.cardDraft.number).toBe("");
  });

  it("clears checkout state and refreshes the selected product when returning to the store", async () => {
    const { result, store } = await renderFlow();
    await act(async () => {
      await result.current.handlers.onSubmitCheckout(checkoutPayload);
    });
    act(() => store.dispatch(setPaymentResult(paymentResult)));

    await act(async () => {
      await result.current.handlers.onBackToStore();
    });

    expect(api.fetchProductById).toHaveBeenCalledWith(product.id);
    expect(store.getState().checkout.step).toBe(1);
    expect(store.getState().checkout.pendingTransaction).toBeNull();
  });
});
