import { fireEvent, render, screen } from "@testing-library/react";
import { TransactionResultView } from "../../src/features/checkout/TransactionResultView";
import type { PayTransactionResponse } from "../../src/services/checkoutApi";

const approvedResult: PayTransactionResponse = {
  transactionId: "transaction-1",
  reference: "CHK-20261128-ABCD1234",
  status: "APPROVED",
  gatewayTransactionId: "gateway-1",
  deliveryStatus: "ASSIGNED",
  updatedStock: 4,
  cardBrand: "VISA",
  cardLastFour: "4242",
};

function renderResult(
  overrides: Partial<React.ComponentProps<typeof TransactionResultView>> = {},
) {
  const props: React.ComponentProps<typeof TransactionResultView> = {
    result: approvedResult,
    onBackToStore: jest.fn(),
    ...overrides,
  };

  return { ...render(<TransactionResultView {...props} />), props };
}

describe("TransactionResultView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows approved payment details and only the return action", () => {
    const { props } = renderResult();

    expect(screen.getByText("APPROVED")).toBeVisible();
    expect(screen.getByRole("heading", { name: "¡Pago aprobado!" })).toBeVisible();
    expect(screen.getByText(
      "Tu transacción fue aprobada y el envío ha sido programado.",
    )).toBeVisible();
    expect(screen.getByText(approvedResult.reference)).toBeVisible();
    expect(screen.getByText(approvedResult.transactionId)).toBeVisible();
    expect(screen.getByText("Asignada")).toBeVisible();
    expect(screen.getByText("VISA · •••• 4242")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Reintentar pago" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Volver a la tienda" }));
    expect(props.onBackToStore).toHaveBeenCalledTimes(1);
  });

  it("shows declined payment, cancellation, and allows retry", () => {
    const onRetryPayment = jest.fn();
    renderResult({
      result: {
        ...approvedResult,
        status: "DECLINED",
        deliveryStatus: "CANCELLED",
        cardBrand: null,
        cardLastFour: "1234",
      },
      onRetryPayment,
    });

    expect(screen.getByText("DECLINED")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Pago rechazado" })).toBeVisible();
    expect(screen.getByText(
      "La entidad o pasarela rechazó el cobro. Puedes reintentar o volver a la tienda.",
    )).toBeVisible();
    expect(screen.getByText("Cancelada")).toBeVisible();
    expect(screen.getByText("•••• 1234")).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar pago" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Reintentar pago" }));
    expect(onRetryPayment).toHaveBeenCalledTimes(1);
  });

  it("shows an error fallback and hides retry when no retry callback is provided", () => {
    renderResult({
      result: {
        ...approvedResult,
        status: "ERROR",
        reference: "",
        transactionId: "",
        cardLastFour: null,
      },
      errorFallback: "No fue posible consultar el pago.",
    });

    expect(screen.getByText("ERROR")).toBeVisible();
    expect(screen.getByRole("heading", {
      name: "No se pudo completar el pago",
    })).toBeVisible();
    expect(screen.getByText("No fue posible consultar el pago.")).toBeVisible();
    expect(screen.queryByText("Referencia")).toBeNull();
    expect(screen.queryByText("ID Transacción")).toBeNull();
    expect(screen.queryByText("Tarjeta")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reintentar pago" })).toBeNull();
  });

  it("uses the default error message when the result and fallback are absent", () => {
    renderResult({ result: null });

    expect(screen.getByText("ERROR")).toBeVisible();
    expect(screen.getByText(
      "Ocurrió un inconveniente al procesar o consultar la transacción.",
    )).toBeVisible();
  });

  it("uses the default error message when the fallback is empty", () => {
    renderResult({
      result: { ...approvedResult, status: "ERROR" },
      errorFallback: "",
    });

    expect(screen.getByText(
      "Ocurrió un inconveniente al procesar o consultar la transacción.",
    )).toBeVisible();
  });

  it("shows retry when available for an error and hides optional card details", () => {
    const onRetryPayment = jest.fn();
    renderResult({
      result: {
        ...approvedResult,
        status: "ERROR",
        cardBrand: null,
        cardLastFour: null,
      },
      onRetryPayment,
    });

    expect(screen.getByRole("button", { name: "Reintentar pago" })).toBeVisible();
    expect(screen.queryByText("Tarjeta")).toBeNull();
  });
});
