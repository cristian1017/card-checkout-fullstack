import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./app/store";
import { ProductPage, type ProductItem } from "./features/products/ProductPage";
import {
  loadProducts,
  refreshProductById,
  selectProduct,
  updateProductStock,
} from "./features/products/productsSlice";
import {
  CheckoutModal,
  type CardFormDraft,
} from "./features/checkout/CheckoutModal";
import { PaymentSummaryBackdrop } from "./features/checkout/PaymentSummaryBackdrop";
import { TransactionResultView } from "./features/checkout/TransactionResultView";
import {
  resetCheckoutFlow,
  setCheckoutError,
  setCustomerAndDelivery,
  setPaymentResult,
  setPendingTransaction,
  setProcessing,
  setQuantity,
  setStep,
} from "./features/checkout/checkoutSlice";
import {
  createPendingTransactionApi,
  fetchTransactionStatusApi,
  payTransactionApi,
  type CustomerInput,
  type DeliveryInput,
  type PayTransactionResponse,
} from "./services/checkoutApi";
import { tokenizeCardInSandbox } from "./services/cardTokenizer";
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
  const {
    step,
    quantity,
    customer,
    delivery,
    cardMeta,
    pendingTransaction,
    result,
    isProcessing,
    errorMessage,
  } = useSelector((state: RootState) => state.checkout);

  const [quantitiesByProductId, setQuantitiesByProductId] = useState<
    Record<string, number>
  >({});
  const [cardDraft, setCardDraft] = useState<CardFormDraft>(EMPTY_CARD_DRAFT);

  useEffect(() => {
    dispatch(loadProducts());
  }, [dispatch]);

  useEffect(() => {
    if (step !== 2 && step !== 3) {
      return;
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, [step]);

  useEffect(() => {
    if (!pendingTransaction || result) {
      return;
    }

    let cancelled = false;
    fetchTransactionStatusApi(pendingTransaction.transactionId)
      .then((latest) => {
        if (cancelled) return;
        if (
          latest.status === "APPROVED" ||
          latest.status === "DECLINED" ||
          latest.status === "ERROR"
        ) {
          const syncedResult: PayTransactionResponse = {
            transactionId: latest.id,
            reference: latest.reference,
            status: latest.status,
            gatewayTransactionId: null,
            deliveryStatus:
              latest.status === "APPROVED" ? "ASSIGNED" : "CANCELLED",
            updatedStock: null,
            cardBrand: cardMeta.brand,
            cardLastFour: cardMeta.lastFour,
          };
          dispatch(setPaymentResult(syncedResult));
        }
      })
      .catch(() => {
        // Si falla la consulta de sincronización, se mantiene el resumen disponible
      });

    return () => {
      cancelled = true;
    };
  }, [pendingTransaction, result, cardMeta.brand, cardMeta.lastFour, dispatch]);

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
    dispatch(selectProduct(product.id));
    dispatch(setQuantity(chosenQuantity));
    dispatch(setStep(2));
  };

  const handleCloseCheckout = () => {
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
    const lastFour = payload.cardDraft.number.replace(/\D/g, "").slice(-4);
    const brand = detectCardBrand(payload.cardDraft.number);
    const nextCardMeta = {
      brand,
      lastFour: lastFour || null,
      installments: payload.cardDraft.installments,
    };

    setCardDraft(payload.cardDraft);
    dispatch(
      setCustomerAndDelivery({
        customer: payload.customer,
        delivery: payload.delivery,
        cardMeta: nextCardMeta,
      }),
    );

    const canReusePending =
      Boolean(pendingTransaction) &&
      pendingTransaction?.status === "PENDING" &&
      !result &&
      pendingTransaction?.productId === activeProduct.id &&
      pendingTransaction?.quantity === quantity;

    if (canReusePending) {
      dispatch(setCheckoutError(""));
      dispatch(setStep(3));
      return;
    }

    dispatch(setProcessing(true));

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
    } finally {
      dispatch(setProcessing(false));
    }
  };

  const handleConfirmAndPay = async () => {
    if (!pendingTransaction) {
      return;
    }

    if (
      !cardDraft.number ||
      !cardDraft.cvc ||
      !cardDraft.expMonth ||
      !cardDraft.expYear
    ) {
      dispatch(
        setCheckoutError(
          "Por seguridad, vuelve al paso anterior para ingresar nuevamente los datos de la tarjeta.",
        ),
      );
      return;
    }

    dispatch(setCheckoutError(""));
    dispatch(setProcessing(true));

    try {
      const tokenized = await tokenizeCardInSandbox({
        number: cardDraft.number,
        cvc: cardDraft.cvc,
        expMonth: cardDraft.expMonth,
        expYear: cardDraft.expYear,
        cardHolder: cardDraft.cardHolder,
      });

      const paymentResponse = await payTransactionApi(
        pendingTransaction.transactionId,
        {
          cardToken: tokenized.token,
          installments: cardDraft.installments || 1,
        },
      );

      if (activeProduct && typeof paymentResponse.updatedStock === "number") {
        dispatch(
          updateProductStock({
            productId: activeProduct.id,
            stock: paymentResponse.updatedStock,
          }),
        );
      }

      // Limpiamos el borrador sensible en memoria tras tokenizar/pagar
      setCardDraft(EMPTY_CARD_DRAFT);
      dispatch(setPaymentResult(paymentResponse));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al procesar el pago";
      dispatch(setCheckoutError(msg));
    } finally {
      dispatch(setProcessing(false));
    }
  };

  const handleBackToStore = async () => {
    const productToRefresh = activeProduct?.id;
    setCardDraft(EMPTY_CARD_DRAFT);
    dispatch(resetCheckoutFlow());

    if (productToRefresh) {
      await dispatch(refreshProductById(productToRefresh));
    } else {
      await dispatch(loadProducts());
    }
  };

  if (step === 4) {
    return (
      <TransactionResultView
        result={result}
        errorFallback={errorMessage}
        onRetryPayment={() => dispatch(setStep(3))}
        onBackToStore={handleBackToStore}
      />
    );
  }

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
        isOpen={step === 2}
        initialCustomer={customer}
        initialDelivery={delivery}
        initialCardDraft={cardDraft}
        isSubmitting={isProcessing}
        serverError={errorMessage}
        onClose={handleCloseCheckout}
        onSubmitCheckout={handleSubmitCheckout}
      />

      <PaymentSummaryBackdrop
        isOpen={step === 3}
        productName={activeProduct?.name ?? "Producto"}
        quantity={quantity}
        transaction={pendingTransaction}
        cardMeta={cardMeta}
        isProcessing={isProcessing}
        errorMessage={errorMessage}
        onBackToForm={() => dispatch(setStep(2))}
        onConfirmAndPay={handleConfirmAndPay}
      />
    </>
  );
}

export default App;
