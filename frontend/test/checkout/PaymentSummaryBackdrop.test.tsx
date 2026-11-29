import { fireEvent, render, screen } from "@testing-library/react";
import { PaymentSummaryBackdrop } from "../../src/features/checkout/PaymentSummaryBackdrop";
import type { SafeCardMeta } from "../../src/features/checkout/checkoutSlice";
import type { CreateTransactionResponse } from "../../src/services/checkoutApi";

const transaction: CreateTransactionResponse = {
  transactionId: "transaction-1",
  reference: "CHK-20261128-ABCD1234",
  status: "PENDING",
  productAmountInCents: 25000000,
  baseFeeInCents: 200000,
  deliveryFeeInCents: 500000,
  totalAmountInCents: 25700000,
  productId: "product-1",
  quantity: 2,
};

const cardMeta: SafeCardMeta = {
  brand: "VISA",
  lastFour: "4242",
  installments: 1,
};

function renderSummary(
  overrides: Partial<React.ComponentProps<typeof PaymentSummaryBackdrop>> = {},
) {
  const props: React.ComponentProps<typeof PaymentSummaryBackdrop> = {
    isOpen: true,
    productName: "Auriculares Studio",
    quantity: 2,
    transaction,
    cardMeta,
    isProcessing: false,
    onBackToForm: jest.fn(),
    onConfirmAndPay: jest.fn(),
    ...overrides,
  };

  return { ...render(<PaymentSummaryBackdrop {...props} />), props };
}

describe("PaymentSummaryBackdrop", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not render when closed or when there is no transaction", () => {
    const closed = renderSummary({ isOpen: false });
    expect(closed.queryByRole("dialog")).toBeNull();
    closed.unmount();

    renderSummary({ transaction: null });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders transaction, product and formatted amount details", () => {
    renderSummary();

    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("heading", { name: "Confirmar transacción" }))
      .toBeVisible();
    expect(screen.getByText("Auriculares Studio")).toBeVisible();
    expect(screen.getByText("x2")).toBeVisible();
    expect(screen.getByText(transaction.reference)).toBeVisible();
    expect(screen.getByText(/250\.000/)).toBeVisible();
    expect(screen.getByText(/2\.000/)).toBeVisible();
    expect(screen.getByText(/5\.000/)).toBeVisible();
    expect(screen.getByText(/257\.000/)).toBeVisible();
    expect(screen.getByText("Tokenización directa en Sandbox · Sin exponer datos sensibles"))
      .toBeVisible();
  });

  it("renders singular card installment details and calls both actions", () => {
    const { props } = renderSummary();

    expect(screen.getByText(/Tarjeta terminada en/)).toHaveTextContent(
      "•••• 4242 · 1 cuota",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Volver a datos de tarjeta y entrega",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Confirmar y Pagar" }));

    expect(props.onBackToForm).toHaveBeenCalledTimes(1);
    expect(props.onConfirmAndPay).toHaveBeenCalledTimes(1);
  });

  it("renders plural installments and omits card details when last four is absent", () => {
    const { rerender } = renderSummary({
      cardMeta: { ...cardMeta, installments: 3 },
    });

    expect(screen.getByText(/Tarjeta terminada en/)).toHaveTextContent(
      "•••• 4242 · 3 cuotas",
    );

    rerender(
      <PaymentSummaryBackdrop
        isOpen
        productName="Auriculares Studio"
        quantity={2}
        transaction={transaction}
        cardMeta={{ ...cardMeta, lastFour: null }}
        isProcessing={false}
        onBackToForm={jest.fn()}
        onConfirmAndPay={jest.fn()}
      />,
    );

    expect(screen.queryByText(/Tarjeta terminada en/)).toBeNull();
  });

  it("shows a payment error message", () => {
    renderSummary({ errorMessage: "El pago fue rechazado" });

    expect(screen.getByRole("alert")).toHaveTextContent("El pago fue rechazado");
  });

  it("shows a disabled processing button and disables going back", () => {
    const { props } = renderSummary({ isProcessing: true });

    expect(
      screen.getByRole("button", { name: "Procesando pago seguro..." }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Volver a datos de tarjeta y entrega" }))
      .toBeDisabled();
    expect(document.querySelector("svg.animate-spin")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Volver a datos de tarjeta y entrega",
      }),
    );
    expect(props.onBackToForm).not.toHaveBeenCalled();
    expect(props.onConfirmAndPay).not.toHaveBeenCalled();
  });
});
