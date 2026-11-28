import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./app/store";
import { ProductPage, type ProductItem } from "./features/products/ProductPage";
import { loadProducts, selectProduct } from "./features/products/productsSlice";
import {
  CheckoutModal,
  type CardFormDraft,
} from "./features/checkout/CheckoutModal";
import {
  setCheckoutError,
  setCustomerAndDelivery,
  setPendingTransaction,
  setProcessing,
  setQuantity,
  setStep,
} from "./features/checkout/checkoutSlice";
import {
  createPendingTransactionApi,
  type CustomerInput,
  type DeliveryInput,
} from "./services/checkoutApi";
import { detectCardBrand } from "./utils/cardValidators";

const EMPTY_CARD_DRAFT: CardFormDraft = {
  number: "",
  cardHolder: "",
  expMonth: "",
  expYear: "",
  cvc: "",
  installments: 1,
};

export function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { items, selectedProductId, isLoading, error } = useSelector(
    (state: RootState) => state.products,
  );
  const { step, quantity, customer, delivery, isProcessing, errorMessage } =
    useSelector((state: RootState) => state.checkout);

  const [quantitiesByProductId, setQuantitiesByProductId] = useState<
    Record<string, number>
  >({});
  const [cardDraft, setCardDraft] = useState<CardFormDraft>(EMPTY_CARD_DRAFT);
  const [modalSessionKey, setModalSessionKey] = useState(0);

  useEffect(() => {
    dispatch(loadProducts());
  }, [dispatch]);

  const activeProduct =
    items.find((p) => p.id === selectedProductId) ?? items[0] ?? null;

  const handleQuantityChange = (productId: string, nextQuantity: number) => {
    setQuantitiesByProductId((prev) => ({
      ...prev,
      [productId]: nextQuantity,
    }));
  };

  const handleOpenCheckout = (product: ProductItem) => {
    const chosenQuantity = quantitiesByProductId[product.id] ?? 1;
    setCardDraft(EMPTY_CARD_DRAFT);
    setModalSessionKey((prev) => prev + 1);
    dispatch(selectProduct(product.id));
    dispatch(setQuantity(chosenQuantity));
    dispatch(setStep(2));
  };

  const handleCloseCheckout = () => {
    console.log("Closing checkout modal");
    setCardDraft(EMPTY_CARD_DRAFT);
    dispatch(setStep(1));
  };

  const handleSubmitCheckout = async (payload: {
    customer: CustomerInput;
    delivery: DeliveryInput;
    cardDraft: CardFormDraft;
  }) => {
    if (!activeProduct) {
      return;
    }

    dispatch(setProcessing(true));
    setCardDraft(payload.cardDraft);

    const lastFour = payload.cardDraft.number.replace(/\D/g, "").slice(-4);
    const brand = detectCardBrand(payload.cardDraft.number);

    dispatch(
      setCustomerAndDelivery({
        customer: payload.customer,
        delivery: payload.delivery,
        cardMeta: {
          brand,
          lastFour: lastFour || null,
          installments: payload.cardDraft.installments,
        },
      }),
    );

    try {
      const pendingTx = await createPendingTransactionApi({
        productId: activeProduct.id,
        quantity,
        customer: payload.customer,
        delivery: payload.delivery,
      });

      dispatch(setPendingTransaction(pendingTx));
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "No se pudo iniciar la transacción";
      dispatch(setCheckoutError(msg));
    }
  };

  return (
    <>
      <ProductPage
        products={items}
        quantitiesByProductId={quantitiesByProductId}
        isLoading={isLoading && items.length === 0}
        errorMessage={error && items.length === 0 ? error : null}
        onQuantityChange={handleQuantityChange}
        onPayWithCreditCard={handleOpenCheckout}
      />

      <CheckoutModal
        key={`checkout-modal-${modalSessionKey}`}
        isOpen={step === 2}
        initialCustomer={customer}
        initialDelivery={delivery}
        initialCardDraft={cardDraft}
        isSubmitting={isProcessing}
        serverError={errorMessage}
        onClose={handleCloseCheckout}
        onSubmitCheckout={handleSubmitCheckout}
      />
    </>
  );
}

export default App;
