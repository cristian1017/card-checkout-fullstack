import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../app/store";
import type { ProductItem } from "../features/products/ProductPage";
import type { CardFormDraft } from "../features/checkout/CheckoutModal";
import {
  loadProducts,
  refreshProductById,
  selectProduct,
  updateProductStock,
} from "../features/products/productsSlice";
import {
  resetCheckoutFlow,
  setCheckoutError,
  setCustomerAndDelivery,
  setPaymentResult,
  setPendingTransaction,
  setProcessing,
  setQuantity,
  setStep,
} from "../features/checkout/checkoutSlice";
import {
  createPendingTransactionApi,
  fetchTransactionStatusApi,
  payTransactionApi,
  type CustomerInput,
  type DeliveryInput,
  type PayTransactionResponse,
} from "../services/checkoutApi";
import { tokenizeCardInSandbox } from "../services/cardTokenizer";
import { detectCardBrand } from "../utils/cardValidators";

const EMPTY_CARD_DRAFT: CardFormDraft = {
  number: "",
  cardHolder: "",
  expMonth: "",
  expYear: "",
  cvc: "",
  installments: 1,
};

interface CheckoutSubmitPayload {
  customer: CustomerInput;
  delivery: DeliveryInput;
  cardDraft: CardFormDraft;
}

export function useCheckoutFlow() {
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
    items.find((product) => product.id === selectedProductId) ??
    items[0] ??
    null;

  const handleQuantityChange = (productId: string, nextQuantity: number) => {
    setQuantitiesByProductId((previous) => ({
      ...previous,
      [productId]: nextQuantity,
    }));
  };

  const handleOpenCheckout = (product: ProductItem) => {
    const chosenQuantity = quantitiesByProductId[product.id] ?? 1;
    dispatch(selectProduct(product.id));
    dispatch(setQuantity(chosenQuantity));
    dispatch(setStep(2));
  };

  const handleSubmitCheckout = async (payload: CheckoutSubmitPayload) => {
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
      const message =
        err instanceof Error
          ? err.message
          : "No se pudo iniciar la transacción";
      dispatch(setCheckoutError(message));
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

      setCardDraft(EMPTY_CARD_DRAFT);
      dispatch(setPaymentResult(paymentResponse));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al procesar el pago";
      dispatch(setCheckoutError(message));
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

  return {
    items,
    step,
    quantity,
    customer,
    delivery,
    cardMeta,
    pendingTransaction,
    result,
    isProcessing,
    errorMessage,
    quantitiesByProductId,
    cardDraft,
    activeProductName: activeProduct?.name ?? "Producto",
    isProductListLoading: isLoading && items.length === 0,
    productErrorMessage: error && items.length === 0 ? error : null,
    handlers: {
      onQuantityChange: handleQuantityChange,
      onPayWithCreditCard: handleOpenCheckout,
      onCloseCheckout: () => dispatch(setStep(1)),
      onSubmitCheckout: handleSubmitCheckout,
      onBackToForm: () => dispatch(setStep(2)),
      onConfirmAndPay: handleConfirmAndPay,
      onRetryPayment: () => dispatch(setStep(3)),
      onBackToStore: handleBackToStore,
    },
  };
}
