import { store } from "../../src/app/store";
import {
  resetCheckoutFlow,
  setProcessing,
  setQuantity,
} from "../../src/features/checkout/checkoutSlice";

jest.mock("../../src/services/checkoutApi", () => ({
  fetchProductByIdApi: jest.fn(),
  fetchProductsApi: jest.fn(),
}));

const STORAGE_KEY = "checkout_flow_safe_state_v1";

describe("application store", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
    store.dispatch(resetCheckoutFlow());
    window.localStorage.removeItem(STORAGE_KEY);
  });

  afterEach(() => {
    store.dispatch(resetCheckoutFlow());
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it("combines products and checkout reducers", () => {
    expect(Object.keys(store.getState()).sort()).toEqual(["checkout", "products"]);
    expect(store.getState().products.items).toEqual([]);
    expect(store.getState().checkout.step).toBe(1);
  });

  it("persists safe checkout state whenever the store changes", () => {
    store.dispatch(setQuantity(3));
    store.dispatch(setProcessing(true));

    expect(store.getState().checkout.quantity).toBe(3);
    expect(store.getState().checkout.isProcessing).toBe(true);

    const persisted = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "{}",
    );
    expect(persisted.quantity).toBe(3);
    expect(persisted.step).toBe(1);
    expect(persisted).not.toHaveProperty("isProcessing");
    expect(persisted).not.toHaveProperty("errorMessage");
  });
});
