import {
  clearPersistedCheckoutState,
  default as checkoutReducer,
  loadPersistedCheckoutState,
  persistSafeCheckoutState,
  resetCheckoutFlow,
  setCheckoutError,
  setCustomerAndDelivery,
  setPaymentResult,
  setPendingTransaction,
  setProcessing,
  setQuantity,
  setStep,
  type CheckoutState,
} from "../../src/features/checkout/checkoutSlice";
import type {
  CreateTransactionResponse,
  PayTransactionResponse,
} from "../../src/services/checkoutApi";

const STORAGE_KEY = "checkout_flow_safe_state_v1";

const pendingTransaction: CreateTransactionResponse = {
  transactionId: "transaction-1",
  reference: "CHK-TEST",
  status: "PENDING",
  productAmountInCents: 250000,
  baseFeeInCents: 200000,
  deliveryFeeInCents: 500000,
  totalAmountInCents: 950000,
  productId: "product-1",
  quantity: 2,
};

const paymentResult: PayTransactionResponse = {
  transactionId: "transaction-1",
  reference: "CHK-TEST",
  status: "APPROVED",
  gatewayTransactionId: "gateway-1",
  deliveryStatus: "ASSIGNED",
  updatedStock: 8,
  cardBrand: "VISA",
  cardLastFour: "4242",
};

const initialState: CheckoutState = {
  step: 1,
  quantity: 1,
  customer: { fullName: "", email: "", phone: "" },
  delivery: { address: "", city: "", department: "", postalCode: "" },
  cardMeta: { brand: null, lastFour: null, installments: 1 },
  pendingTransaction: null,
  result: null,
  isProcessing: false,
  errorMessage: null,
};

describe("checkoutSlice persistence", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
  });

  it("returns no persisted state when local storage is empty", () => {
    expect(loadPersistedCheckoutState()).toBeUndefined();
  });

  it("hydrates a complete checkout and its pending transaction", () => {
    const persisted = {
      step: 3,
      quantity: 4,
      customer: { fullName: "Ana", email: "ana@example.com", phone: "300" },
      delivery: {
        address: "Calle 1",
        city: "Cali",
        department: "Valle",
        postalCode: "760001",
      },
      cardMeta: { brand: "VISA", lastFour: "4242", installments: 3 },
      pendingTransaction: { ...pendingTransaction, quantity: 2 },
      result: paymentResult,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));

    expect(loadPersistedCheckoutState()).toEqual({
      ...persisted,
      pendingTransaction: {
        ...pendingTransaction,
        quantity: 2,
      },
    });
  });

  it("uses the saved checkout quantity if the pending transaction quantity is invalid", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        quantity: 5,
        pendingTransaction: { ...pendingTransaction, quantity: 0 },
      }),
    );

    expect(loadPersistedCheckoutState()?.pendingTransaction?.quantity).toBe(5);
  });

  it("defaults an invalid pending quantity to one when no checkout quantity exists", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        pendingTransaction: { ...pendingTransaction, quantity: -1 },
      }),
    );

    expect(loadPersistedCheckoutState()?.pendingTransaction?.quantity).toBe(1);
  });

  it("fills omitted persisted values with checkout defaults", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({}));

    expect(loadPersistedCheckoutState()).toEqual({
      step: 1,
      quantity: 1,
      customer: initialState.customer,
      delivery: initialState.delivery,
      cardMeta: initialState.cardMeta,
      pendingTransaction: null,
      result: null,
    });
  });

  it("ignores malformed JSON and storage read errors", () => {
    window.localStorage.setItem(STORAGE_KEY, "{invalid");
    expect(loadPersistedCheckoutState()).toBeUndefined();

    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    expect(loadPersistedCheckoutState()).toBeUndefined();
  });

  it("persists only the safe checkout snapshot", () => {
    const state: CheckoutState = {
      ...initialState,
      step: 3,
      quantity: 2,
      customer: { fullName: "Ana", email: "ana@example.com", phone: "300" },
      pendingTransaction,
      isProcessing: true,
      errorMessage: "temporary error",
    };

    persistSafeCheckoutState(state);

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(saved).toEqual({
      step: 3,
      quantity: 2,
      customer: state.customer,
      delivery: state.delivery,
      cardMeta: state.cardMeta,
      pendingTransaction,
      result: null,
    });
    expect(saved).not.toHaveProperty("isProcessing");
    expect(saved).not.toHaveProperty("errorMessage");
  });

  it("ignores storage write and removal errors", () => {
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    expect(() => persistSafeCheckoutState(initialState)).not.toThrow();

    jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    expect(() => clearPersistedCheckoutState()).not.toThrow();
  });
});

describe("checkoutReducer", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
  });

  it("starts with default checkout state", () => {
    expect(checkoutReducer(undefined, { type: "unknown" })).toEqual(initialState);
  });

  it("changes the step and clears errors", () => {
    const state = checkoutReducer(
      { ...initialState, errorMessage: "previous error" },
      setStep(2),
    );

    expect(state.step).toBe(2);
    expect(state.errorMessage).toBeNull();
  });

  it("keeps quantity at one or greater", () => {
    expect(checkoutReducer(initialState, setQuantity(0)).quantity).toBe(1);
    expect(checkoutReducer(initialState, setQuantity(-4)).quantity).toBe(1);
    expect(checkoutReducer(initialState, setQuantity(3)).quantity).toBe(3);
  });

  it("sets customer, delivery, and safe card metadata", () => {
    const customer = { fullName: "Ana", email: "ana@example.com", phone: "300" };
    const delivery = {
      address: "Calle 1",
      city: "Cali",
      department: "Valle",
      postalCode: "760001",
    };
    const cardMeta = { brand: "VISA", lastFour: "4242", installments: 2 };

    const state = checkoutReducer(
      initialState,
      setCustomerAndDelivery({ customer, delivery, cardMeta }),
    );

    expect(state).toMatchObject({ customer, delivery, cardMeta });
  });

  it("stores a pending transaction and advances to summary", () => {
    const state = checkoutReducer(
      { ...initialState, errorMessage: "old error" },
      setPendingTransaction(pendingTransaction),
    );

    expect(state.pendingTransaction).toBe(pendingTransaction);
    expect(state.step).toBe(3);
    expect(state.errorMessage).toBeNull();
  });

  it("updates processing state", () => {
    expect(checkoutReducer(initialState, setProcessing(true)).isProcessing)
      .toBe(true);
    expect(checkoutReducer(
      { ...initialState, isProcessing: true },
      setProcessing(false),
    ).isProcessing).toBe(false);
  });

  it("stores payment results, finishes processing and advances to result", () => {
    const state = checkoutReducer(
      { ...initialState, isProcessing: true, errorMessage: "old error" },
      setPaymentResult(paymentResult),
    );

    expect(state.result).toBe(paymentResult);
    expect(state.isProcessing).toBe(false);
    expect(state.step).toBe(4);
    expect(state.errorMessage).toBeNull();
  });

  it("sets checkout errors and stops processing", () => {
    const state = checkoutReducer(
      { ...initialState, isProcessing: true },
      setCheckoutError("Payment failed"),
    );

    expect(state.errorMessage).toBe("Payment failed");
    expect(state.isProcessing).toBe(false);
  });

  it("resets the checkout and clears persisted state", () => {
    window.localStorage.setItem(STORAGE_KEY, "persisted");
    const state = checkoutReducer(
      {
        ...initialState,
        step: 4,
        quantity: 4,
        customer: { fullName: "Ana", email: "ana@example.com", phone: "300" },
        delivery: {
          address: "Calle 1",
          city: "Cali",
          department: "Valle",
          postalCode: "760001",
        },
        cardMeta: { brand: "VISA", lastFour: "4242", installments: 3 },
        pendingTransaction,
        result: paymentResult,
        isProcessing: true,
        errorMessage: "failed",
      },
      resetCheckoutFlow(),
    );

    expect(state).toEqual(initialState);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
