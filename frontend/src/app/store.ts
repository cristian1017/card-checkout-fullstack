import { configureStore } from '@reduxjs/toolkit';
import checkoutReducer, {
  persistSafeCheckoutState,
} from '../features/checkout/checkoutSlice';
import productsReducer from '../features/products/productsSlice';

export const store = configureStore({
  reducer: {
    products: productsReducer,
    checkout: checkoutReducer,
  },
});

store.subscribe(() => {
  persistSafeCheckoutState(store.getState().checkout);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;