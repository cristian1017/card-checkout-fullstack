import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  CheckoutModal,
  type CardFormDraft,
} from "../../src/features/checkout/CheckoutModal";
import type {
  CustomerInput,
  DeliveryInput,
} from "../../src/services/checkoutApi";

const initialCardDraft: CardFormDraft = {
  number: "4242424242424242",
  cardHolder: "Ana Perez",
  expMonth: "12",
  expYear: "99",
  cvc: "123",
  installments: 1,
};

const initialCustomer: CustomerInput = {
  fullName: "Ana Pérez",
  email: "ana@example.com",
  phone: "3001234567",
};

const initialDelivery: DeliveryInput = {
  address: "Calle 10 # 20-30",
  city: "Medellín",
  department: "Antioquia",
  postalCode: "050021",
};

function renderCheckoutModal(
  overrides: Partial<React.ComponentProps<typeof CheckoutModal>> = {},
) {
  const props: React.ComponentProps<typeof CheckoutModal> = {
    isOpen: true,
    initialCustomer,
    initialDelivery,
    initialCardDraft,
    onClose: jest.fn(),
    onSubmitCheckout: jest.fn(),
    ...overrides,
  };
  return { ...render(<CheckoutModal {...props} />), props };
}

function submitCheckout() {
  fireEvent.click(screen.getByRole("button", { name: "Continuar al resumen" }));
}

function openDeliveryTab() {
  fireEvent.click(screen.getByRole("tab", { name: "2. Entrega" }));
}

describe("CheckoutModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not render when closed", () => {
    renderCheckoutModal({ isOpen: false });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders card details and closes when requested", () => {
    const { props } = renderCheckoutModal();

    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(screen.getByLabelText("Número de tarjeta")).toHaveValue(
      "4242 4242 4242 4242",
    );
    expect(screen.getByLabelText("VISA")).toBeVisible();
    expect(screen.getByLabelText("Nombre del titular")).toHaveValue("Ana Perez");

    fireEvent.click(screen.getByRole("button", { name: "Cerrar modal" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("disables closing and submitting while a checkout is being created", () => {
    renderCheckoutModal({ isSubmitting: true });

    expect(screen.getByRole("button", { name: "Cerrar modal" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Creando orden..." })).toBeDisabled();
  });

  it("shows a server error", () => {
    renderCheckoutModal({ serverError: "No se pudo crear la transacción" });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se pudo crear la transacción",
    );
  });

  it("sanitizes card number and expiration changes and restricts CVC to digits", () => {
    renderCheckoutModal();

    const cardNumber = screen.getByLabelText("Número de tarjeta");
    fireEvent.change(cardNumber, {
      target: { value: "4242-abcd-4242-4242-4242-4242" },
    });
    expect(cardNumber).toHaveValue("4242 4242 4242 4242 424");

    const expiry = screen.getByLabelText("Vencimiento (MM/AA)");
    fireEvent.change(expiry, { target: { value: "1a2299" } });
    expect(expiry).toHaveValue("12/29");
    fireEvent.change(expiry, { target: { value: "" } });
    expect(expiry).toHaveValue("");

    const cvc = screen.getByLabelText("CVC / CVV");
    fireEvent.change(cvc, { target: { value: "1a2b34567" } });
    expect(cvc).toHaveValue("1234");
  });

  it("detects MasterCard and hides the badge for an unsupported brand", () => {
    renderCheckoutModal();
    const cardNumber = screen.getByLabelText("Número de tarjeta");

    fireEvent.change(cardNumber, {
      target: { value: "5555 5555 5555 4444" },
    });
    expect(screen.getByLabelText("MasterCard")).toBeVisible();

    fireEvent.change(cardNumber, { target: { value: "6011111111111117" } });
    expect(screen.queryByLabelText("MasterCard")).toBeNull();
    expect(screen.queryByLabelText("VISA")).toBeNull();
  });

  it("updates installments and switches to delivery details", () => {
    renderCheckoutModal();

    fireEvent.change(screen.getByLabelText("Cuotas"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar a entrega" }));

    expect(screen.getByRole("tab", { name: "2. Entrega" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByLabelText("Nombre completo")).toHaveValue("Ana Pérez");
  });

  it("rejects an invalid card number and clears the error after editing", () => {
    renderCheckoutModal({
      initialCardDraft: { ...initialCardDraft, number: "123" },
    });

    submitCheckout();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingresa un número de tarjeta válido",
    );

    fireEvent.change(screen.getByLabelText("Número de tarjeta"), {
      target: { value: initialCardDraft.number },
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("requires a cardholder name of at least six trimmed characters", () => {
    renderCheckoutModal({
      initialCardDraft: { ...initialCardDraft, cardHolder: " Abcde " },
    });

    submitCheckout();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "mínimo 6 caracteres",
    );

    fireEvent.change(screen.getByLabelText("Nombre del titular"), {
      target: { value: " Abcdef " },
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rejects an invalid or expired expiration date", () => {
    renderCheckoutModal({
      initialCardDraft: { ...initialCardDraft, expMonth: "13" },
    });

    submitCheckout();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La fecha de vencimiento no es válida o ya está expirada.",
    );
  });

  it("rejects an invalid CVC", () => {
    renderCheckoutModal({
      initialCardDraft: { ...initialCardDraft, cvc: "12" },
    });

    submitCheckout();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingresa un código de seguridad (CVC) de 3 o 4 dígitos.",
    );
  });

  it("rejects installments outside the supported range", () => {
    renderCheckoutModal({
      initialCardDraft: { ...initialCardDraft, installments: 37 },
    });

    submitCheckout();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Selecciona entre 1 y 36 cuotas.",
    );
  });

  it.each([
    ["full name", { fullName: " Al " }, "Ingresa tu nombre completo para la entrega."],
    ["email", { email: "invalid-email" }, "Ingresa un correo electrónico válido."],
    ["phone", { phone: "123" }, "Ingresa un número de teléfono válido."],
  ])("validates customer %s in the delivery tab", (_field, customerChanges, expectedError) => {
    renderCheckoutModal({
      initialCustomer: { ...initialCustomer, ...customerChanges },
    });

    openDeliveryTab();
    submitCheckout();

    expect(screen.getByRole("alert")).toHaveTextContent(expectedError);
  });

  it.each([
    ["address", { address: "123 " }, "Ingresa la dirección de entrega."],
    ["city", { city: "A" }, "Ingresa la ciudad y el departamento de envío."],
    ["department", { department: "A" }, "Ingresa la ciudad y el departamento de envío."],
  ])("validates delivery %s", (_field, deliveryChanges, expectedError) => {
    renderCheckoutModal({
      initialDelivery: { ...initialDelivery, ...deliveryChanges },
    });

    openDeliveryTab();
    submitCheckout();

    expect(screen.getByRole("alert")).toHaveTextContent(expectedError);
  });

  it("updates all delivery fields and clears an existing validation message", () => {
    renderCheckoutModal({
      initialCustomer: { ...initialCustomer, fullName: "Al" },
    });

    openDeliveryTab();
    submitCheckout();
    expect(screen.getByRole("alert")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Nombre completo"), {
      target: { value: "  Ana Pérez " },
    });
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: " ana@example.com " },
    });
    fireEvent.change(screen.getByLabelText("Teléfono"), {
      target: { value: " 3001234567 " },
    });
    fireEvent.change(screen.getByLabelText("Dirección de envío"), {
      target: { value: " Calle Nueva 123 " },
    });
    fireEvent.change(screen.getByLabelText("Ciudad"), {
      target: { value: " Cali " },
    });
    fireEvent.change(screen.getByLabelText("Departamento"), {
      target: { value: " Valle " },
    });
    fireEvent.change(screen.getByLabelText("Código postal (opcional)"), {
      target: { value: " 760001 " },
    });

    expect(screen.getByLabelText("Nombre completo")).toHaveValue("  Ana Pérez ");
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue(
      "ana@example.com",
    );
    expect(screen.getByLabelText("Teléfono")).toHaveValue(" 3001234567 ");
    expect(screen.getByLabelText("Dirección de envío")).toHaveValue(
      " Calle Nueva 123 ",
    );
    expect(screen.getByLabelText("Ciudad")).toHaveValue(" Cali ");
    expect(screen.getByLabelText("Departamento")).toHaveValue(" Valle ");
    expect(screen.getByLabelText("Código postal (opcional)")).toHaveValue(
      " 760001 ",
    );
  });

  it("submits normalized customer, delivery, and card data", async () => {
    const onSubmitCheckout = jest.fn();
    renderCheckoutModal({
      initialCardDraft: {
        ...initialCardDraft,
        cardHolder: "  Ana Perez  ",
        installments: 0,
      },
      initialCustomer: {
        fullName: "  Ana Pérez  ",
        email: "  ana@example.com  ",
        phone: " 3001234567 ",
      },
      initialDelivery: {
        ...initialDelivery,
        address: " Calle 10 # 20-30 ",
        postalCode: "   ",
      },
      onSubmitCheckout,
    });

    submitCheckout();

    await waitFor(() => expect(onSubmitCheckout).toHaveBeenCalledTimes(1));
    expect(onSubmitCheckout).toHaveBeenCalledWith({
      customer: {
        fullName: "Ana Pérez",
        email: "ana@example.com",
        phone: "3001234567",
      },
      delivery: {
        address: "Calle 10 # 20-30",
        city: "Medellín",
        department: "Antioquia",
        postalCode: undefined,
      },
      cardDraft: {
        ...initialCardDraft,
        cardHolder: "Ana Perez",
        installments: 1,
      },
    });
  });
});
