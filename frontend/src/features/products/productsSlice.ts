import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { fetchProductByIdApi, fetchProductsApi } from '../../services/checkoutApi';
import type { ProductItem } from '../../interfaces/product';

interface ProductsState {
  items: ProductItem[];
  selectedProductId: string | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: ProductsState = {
  items: [],
  selectedProductId: null,
  isLoading: false,
  error: null,
};

export const loadProducts = createAsyncThunk(
  'products/loadAll',
  async () => fetchProductsApi(),
);

export const refreshProductById = createAsyncThunk(
  'products/refreshById',
  async (productId: string) => fetchProductByIdApi(productId),
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    selectProduct(state, action: PayloadAction<string>) {
      state.selectedProductId = action.payload;
    },
    updateProductStock(
      state,
      action: PayloadAction<{ productId: string; stock: number }>,
    ) {
      const target = state.items.find((p) => p.id === action.payload.productId);
      if (target) {
        target.stock = action.payload.stock;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProducts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loadProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
        if (!state.selectedProductId && action.payload.length > 0) {
          state.selectedProductId = action.payload[0].id;
        }
      })
      .addCase(loadProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Error al cargar productos';
      })
      .addCase(refreshProductById.fulfilled, (state, action) => {
        const idx = state.items.findIndex((p) => p.id === action.payload.id);
        if (idx >= 0) {
          state.items[idx] = action.payload;
        } else {
          state.items.push(action.payload);
        }
      });
  },
});

export const { selectProduct, updateProductStock } = productsSlice.actions;
export default productsSlice.reducer;