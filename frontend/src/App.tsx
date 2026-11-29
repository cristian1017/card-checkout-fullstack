import { CheckoutModal } from "./features/checkout/CheckoutModal";
import { PaymentSummaryBackdrop } from "./features/checkout/PaymentSummaryBackdrop";
import { TransactionResultView } from "./features/checkout/TransactionResultView";
import { ProductPage } from "./features/products/ProductPage";
import { useBodyScrollLock } from "./hooks/useBodyScrollLock";
import { useCheckoutFlow } from "./hooks/useCheckoutFlow";

export function App() {
  const checkout = useCheckoutFlow();
  useBodyScrollLock(checkout.step === 2 || checkout.step === 3);

  if (checkout.step === 4) {
    return (
      <TransactionResultView
        result={checkout.result}
        errorFallback={checkout.errorMessage}
        onRetryPayment={checkout.handlers.onRetryPayment}
        onBackToStore={checkout.handlers.onBackToStore}
      />
    );
  }

  return (
    <>
      <ProductPage
        products={checkout.items}
        quantitiesByProductId={checkout.quantitiesByProductId}
        isLoading={checkout.isProductListLoading}
        errorMessage={checkout.productErrorMessage}
        onQuantityChange={checkout.handlers.onQuantityChange}
        onPayWithCreditCard={checkout.handlers.onPayWithCreditCard}
      />

      <CheckoutModal
        isOpen={checkout.step === 2}
        initialCustomer={checkout.customer}
        initialDelivery={checkout.delivery}
        initialCardDraft={checkout.cardDraft}
        isSubmitting={checkout.isProcessing}
        serverError={checkout.errorMessage}
        onClose={checkout.handlers.onCloseCheckout}
        onSubmitCheckout={checkout.handlers.onSubmitCheckout}
      />

      <PaymentSummaryBackdrop
        isOpen={checkout.step === 3}
        productName={checkout.activeProductName}
        quantity={checkout.quantity}
        transaction={checkout.pendingTransaction}
        cardMeta={checkout.cardMeta}
        isProcessing={checkout.isProcessing}
        errorMessage={checkout.errorMessage}
        onBackToForm={checkout.handlers.onBackToForm}
        onConfirmAndPay={checkout.handlers.onConfirmAndPay}
      />
    </>
  );
}

export default App;
