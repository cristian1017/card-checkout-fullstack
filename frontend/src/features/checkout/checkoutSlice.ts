import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  CreateTransactionResponse,
  CustomerInput,
  DeliveryInput,
  PayTransactionResponse,
} from "../../services/checkoutApi";

export type CheckoutStep = 1 | 2 | 3 | 4 | 5;

export interface SafeCardMeta {
  brand: string | null;
  lastFour: string | null;
  installments: number;
}

export interface CheckoutState {
  step: CheckoutStep;
  quantity: number;
  customer: CustomerInput;
  delivery: DeliveryInput;
  cardMeta: SafeCardMeta;
  pendingTransaction: CreateTransactionResponse | null;
  result: PayTransactionResponse | null;
  isProcessing: boolean;
  errorMessage: string | null;
}

const STORAGE_KEY = "checkout_flow_safe_state_v1";

const defaultState: CheckoutState = {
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

export function loadPersistedCheckoutState():
  | Partial<CheckoutState>
  | undefined {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return undefined;
    }

    const parsed = JSON.parse(raw) as Partial<CheckoutState>;
    const hydratedPendingTransaction = parsed.pendingTransaction
      ? {
          ...parsed.pendingTransaction,
          productId: parsed.pendingTransaction.productId,
          quantity:
            typeof parsed.pendingTransaction.quantity === "number" &&
            parsed.pendingTransaction.quantity > 0
              ? parsed.pendingTransaction.quantity
              : (parsed.quantity ?? 1),
        }
      : null;

    return {
      step: parsed.step ?? 1,
      quantity: parsed.quantity ?? 1,
      customer: parsed.customer ?? defaultState.customer,
      delivery: parsed.delivery ?? defaultState.delivery,
      cardMeta: parsed.cardMeta ?? defaultState.cardMeta,
      pendingTransaction: hydratedPendingTransaction,
      result: parsed.result ?? null,
    };
  } catch {
    return undefined;
  }
}

export function persistSafeCheckoutState(state: CheckoutState): void {
  try {
    const safeSnapshot = {
      step: state.step,
      quantity: state.quantity,
      customer: state.customer,
      delivery: state.delivery,
      cardMeta: state.cardMeta,
      pendingTransaction: state.pendingTransaction,
      result: state.result,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeSnapshot));
  } catch {
    // Ignorar errores de almacenamiento (ej. modo privado)
  }
}

export function clearPersistedCheckoutState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

const initialState: CheckoutState = {
  ...defaultState,
  ...(loadPersistedCheckoutState() ?? {}),
};

const checkoutSlice = createSlice({
  name: "checkout",
  initialState,
  reducers: {
    setStep(state, action: PayloadAction<CheckoutStep>) {
      state.step = action.payload;
      state.errorMessage = null;
    },
    setQuantity(state, action: PayloadAction<number>) {
      state.quantity = Math.max(1, action.payload);
    },
    setCustomerAndDelivery(
      state,
      action: PayloadAction<{
        customer: CustomerInput;
        delivery: DeliveryInput;
        cardMeta: SafeCardMeta;
      }>,
    ) {
      state.customer = action.payload.customer;
      state.delivery = action.payload.delivery;
      state.cardMeta = action.payload.cardMeta;
    },
    setPendingTransaction(
      state,
      action: PayloadAction<CreateTransactionResponse>,
    ) {
      state.pendingTransaction = action.payload;
      state.step = 3;
      state.errorMessage = null;
    },
    setProcessing(state, action: PayloadAction<boolean>) {
      state.isProcessing = action.payload;
    },
    setPaymentResult(state, action: PayloadAction<PayTransactionResponse>) {
      state.result = action.payload;
      state.isProcessing = false;
      state.step = 4;
      state.errorMessage = null;
    },
    setCheckoutError(state, action: PayloadAction<string>) {
      state.isProcessing = false;
      state.errorMessage = action.payload;
    },
    resetCheckoutFlow(state) {
      state.step = 1;
      state.quantity = 1;
      state.customer = { fullName: "", email: "", phone: "" };
      state.delivery = {
        address: "",
        city: "",
        department: "",
        postalCode: "",
      };
      state.cardMeta = { brand: null, lastFour: null, installments: 1 };
      state.pendingTransaction = null;
      state.result = null;
      state.isProcessing = false;
      state.errorMessage = null;
      clearPersistedCheckoutState();
    },
  },
});

export const {
  setStep,
  setQuantity,
  setCustomerAndDelivery,
  setPendingTransaction,
  setProcessing,
  setPaymentResult,
  setCheckoutError,
  resetCheckoutFlow,
} = checkoutSlice.actions;

export default checkoutSlice.reducer;
