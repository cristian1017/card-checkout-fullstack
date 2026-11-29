import { configureStore } from "@reduxjs/toolkit";
import {
  default as productsReducer,
  loadProducts,
  refreshProductById,
  selectProduct,
  updateProductStock,
} from "../../src/features/products/productsSlice";
import type { ProductItem } from "../../src/features/products/ProductPage";
import {
  fetchProductByIdApi,
  fetchProductsApi,
} from "../../src/services/checkoutApi";

jest.mock("../../src/services/checkoutApi", () => ({
  fetchProductByIdApi: jest.fn(),
  fetchProductsApi: jest.fn(),
}));

const apiFetchProducts = jest.mocked(fetchProductsApi);
const apiFetchProductById = jest.mocked(fetchProductByIdApi);

const productA: ProductItem = {
  id: "product-a",
  name: "Auriculares",
  description: "Auriculares inalámbricos",
  priceInCents: 250000,
  stock: 5,
  imageUrl: "/auriculares.jpg",
};

const productB: ProductItem = {
  id: "product-b",
  name: "Teclado",
  description: "Teclado mecánico",
  priceInCents: 180000,
  stock: 3,
  imageUrl: "/teclado.jpg",
};

describe("productsReducer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("starts with an empty product state", () => {
    expect(productsReducer(undefined, { type: "unknown" })).toEqual({
      items: [],
      selectedProductId: null,
      isLoading: false,
      error: null,
    });
  });

  it("selects a product and updates stock only when that product exists", () => {
    const stateWithProducts = productsReducer(
      productsReducer(undefined, loadProducts.fulfilled([productA], "req-1")),
      selectProduct(productA.id),
    );
    expect(stateWithProducts.selectedProductId).toBe(productA.id);

    const updatedState = productsReducer(
      stateWithProducts,
      updateProductStock({ productId: productA.id, stock: 2 }),
    );
    expect(updatedState.items[0].stock).toBe(2);

    const unchangedState = productsReducer(
      updatedState,
      updateProductStock({ productId: "missing", stock: 0 }),
    );
    expect(unchangedState.items).toEqual(updatedState.items);
  });

  it("sets loading state and selects the first loaded product when none is selected", () => {
    const pending = productsReducer(undefined, loadProducts.pending("req-1"));
    expect(pending.isLoading).toBe(true);
    expect(pending.error).toBeNull();

    const fulfilled = productsReducer(
      pending,
      loadProducts.fulfilled([productA, productB], "req-1"),
    );
    expect(fulfilled).toMatchObject({
      items: [productA, productB],
      selectedProductId: productA.id,
      isLoading: false,
      error: null,
    });
  });

  it("preserves an existing selection and does not select from an empty result", () => {
    const selected = productsReducer(
      { ...productsReducer(undefined, { type: "unknown" }), selectedProductId: "chosen" },
      loadProducts.fulfilled([productA], "req-1"),
    );
    expect(selected.selectedProductId).toBe("chosen");

    const empty = productsReducer(
      productsReducer(undefined, loadProducts.pending("req-2")),
      loadProducts.fulfilled([], "req-2"),
    );
    expect(empty.items).toEqual([]);
    expect(empty.selectedProductId).toBeNull();
  });

  it("stores rejected load errors and falls back when the error message is empty", () => {
    const rejected = productsReducer(
      productsReducer(undefined, loadProducts.pending("req-1")),
      loadProducts.rejected(new Error("network unavailable"), "req-1"),
    );
    expect(rejected.isLoading).toBe(false);
    expect(rejected.error).toBe("network unavailable");

    const fallback = productsReducer(
      productsReducer(undefined, loadProducts.pending("req-2")),
      loadProducts.rejected(new Error(""), "req-2"),
    );
    expect(fallback.error).toBe("Error al cargar productos");
  });

  it("loads the catalogue through its async thunk", async () => {
    apiFetchProducts.mockResolvedValue([productA]);
    const store = configureStore({ reducer: productsReducer });

    await store.dispatch(loadProducts());

    expect(apiFetchProducts).toHaveBeenCalledTimes(1);
    expect(store.getState()).toMatchObject({
      items: [productA],
      selectedProductId: productA.id,
      isLoading: false,
    });
  });

  it("refreshes an existing product or appends a previously unknown one", async () => {
    const refreshedProductA = { ...productA, stock: 2 };
    apiFetchProductById
      .mockResolvedValueOnce(refreshedProductA)
      .mockResolvedValueOnce(productB);
    const store = configureStore({
      reducer: productsReducer,
      preloadedState: {
        items: [productA],
        selectedProductId: productA.id,
        isLoading: false,
        error: null,
      },
    });

    await store.dispatch(refreshProductById(productA.id));
    expect(store.getState().items).toEqual([refreshedProductA]);

    await store.dispatch(refreshProductById(productB.id));
    expect(store.getState().items).toEqual([refreshedProductA, productB]);
    expect(apiFetchProductById).toHaveBeenNthCalledWith(1, productA.id);
    expect(apiFetchProductById).toHaveBeenNthCalledWith(2, productB.id);
  });
});
