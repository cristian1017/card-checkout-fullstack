import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App";
import { useBodyScrollLock } from "../src/hooks/useBodyScrollLock";
import { useCheckoutFlow } from "../src/hooks/useCheckoutFlow";
import type { ProductItem } from "../src/features/products/ProductPage";
import type { CardFormDraft } from "../src/features/checkout/CheckoutModal";
import type {
  CreateTransactionResponse,
  PayTransactionResponse,
} from "../src/services/checkoutApi";

jest.mock("../src/hooks/useBodyScrollLock", () => ({
  useBodyScrollLock: jest.fn(),
}));

jest.mock("../src/hooks/useCheckoutFlow", () => ({
  useCheckoutFlow: jest.fn(),
}));

const product: ProductItem = {
  id: "product-1",
  name: "Test product",
  description: "Test description",
  priceInCents: 100000,
  stock: 5,
  imageUrl: "/product.jpg",
};

const transaction: CreateTransactionResponse = {
  transactionId: "tx-1",
  reference: "ref-1",
  status: "PENDING",
  productAmountInCents: 100000,
  baseFeeInCents: 5000,
  deliveryFeeInCents: 10000,
  totalAmountInCents: 115000,
};

const result: PayTransactionResponse = {
  transactionId: "tx-1",
  reference: "ref-1",
  status: "APPROVED",
  gatewayTransactionId: "gateway-1",
  deliveryStatus: "ASSIGNED",
  updatedStock: 4,
  cardBrand: "VISA",
  cardLastFour: "1111",
};

const cardDraft: CardFormDraft = {
  number: "4111111111111111",
  cardHolder: "Taylor Sample",
  expMonth: "12",
  expYear: "2030",
  cvc: "123",
  installments: 1,
};

const handlers = {
  onQuantityChange: jest.fn(),
  onPayWithCreditCard: jest.fn(),
  onCloseCheckout: jest.fn(),
  onSubmitCheckout: jest.fn(),
  onBackToForm: jest.fn(),
  onConfirmAndPay: jest.fn(),
  onRetryPayment: jest.fn(),
  onBackToStore: jest.fn(),
};

const defaultFlow: ReturnType<typeof useCheckoutFlow> = {
  items: [product],
  step: 1,
  quantity: 1,
  customer: { fullName: "", email: "", phone: "" },
  delivery: { address: "", city: "", department: "", postalCode: "" },
  cardMeta: { brand: null, lastFour: null, installments: 1 },
  pendingTransaction: null,
  result: null,
  isProcessing: false,
  errorMessage: null,
  quantitiesByProductId: {},
  cardDraft,
  activeProductName: product.name,
  isProductListLoading: false,
  productErrorMessage: null,
  handlers,
};

function renderApp(flow: ReturnType<typeof useCheckoutFlow> = defaultFlow) {
  jest.mocked(useCheckoutFlow).mockReturnValue(flow);
  return render(<App />);
}

describe("App composition", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the product catalogue and leaves scroll unlocked on the store step", () => {
    renderApp();

    expect(screen.getByRole("heading", { name: product.name })).toBeVisible();
    expect(useBodyScrollLock).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders the checkout form and locks scrolling on step two", () => {
    renderApp({ ...defaultFlow, step: 2 });

    expect(screen.getByRole("dialog", { name: "Datos de pago y entrega" })).toBeVisible();
    expect(useBodyScrollLock).toHaveBeenCalledWith(true);
  });

  it("renders the payment summary and delegates its actions", () => {
    renderApp({
      ...defaultFlow,
      step: 3,
      pendingTransaction: transaction,
    });

    expect(screen.getByRole("dialog", { name: "Confirmar transacción" })).toBeVisible();
    expect(screen.getByText("ref-1")).toBeVisible();
    expect(useBodyScrollLock).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole("button", { name: "Confirmar y Pagar" }));
    expect(handlers.onConfirmAndPay).toHaveBeenCalledTimes(1);
  });

  it("renders the transaction result and delegates returning to the store", () => {
    renderApp({ ...defaultFlow, step: 4, result });

    expect(screen.getByRole("heading", { name: "¡Pago aprobado!" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Volver a la tienda" }));
    expect(handlers.onBackToStore).toHaveBeenCalledTimes(1);
    expect(useBodyScrollLock).toHaveBeenCalledWith(false);
  });
});
