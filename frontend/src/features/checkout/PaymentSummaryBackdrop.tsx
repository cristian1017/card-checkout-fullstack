import { ArrowLeft, Lock, Loader2, ShieldCheck } from 'lucide-react';
import { formatCopFromCents } from '../../utils/formatCurrency';
import type { CreateTransactionResponse } from '../../services/checkoutApi';
import type { SafeCardMeta } from './checkoutSlice';

interface PaymentSummaryBackdropProps {
  isOpen: boolean;
  productName: string;
  quantity: number;
  transaction: CreateTransactionResponse | null;
  cardMeta: SafeCardMeta;
  isProcessing: boolean;
  errorMessage?: string | null;
  onBackToForm: () => void;
  onConfirmAndPay: () => Promise<void> | void;
}

export function PaymentSummaryBackdrop({
  isOpen,
  productName,
  quantity,
  transaction,
  cardMeta,
  isProcessing,
  errorMessage = null,
  onBackToForm,
  onConfirmAndPay,
}: PaymentSummaryBackdropProps) {
  if (!isOpen || !transaction) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-summary-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Paso 3 de 4 · Resumen del pago
            </p>
            <h2 id="payment-summary-title" className="text-lg font-bold">
              Confirmar transacción
            </h2>
          </div>

          <button
            type="button"
            onClick={onBackToForm}
            disabled={isProcessing}
            aria-label="Volver a datos de tarjeta y entrega"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl bg-slate-50 p-3.5 text-sm">
          <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
            <span className="truncate">{productName}</span>
            <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-xs font-bold text-slate-700 shadow-2xs">
              x{quantity}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Referencia: <span className="font-mono">{transaction.reference}</span>
          </p>
          {cardMeta.lastFour && (
            <p className="mt-1 text-xs text-slate-600">
              Tarjeta terminada en{' '}
              <span className="font-semibold">•••• {cardMeta.lastFour}</span> ·{' '}
              {cardMeta.installments}{' '}
              {cardMeta.installments === 1 ? 'cuota' : 'cuotas'}
            </p>
          )}
        </div>

        <dl className="mb-4 space-y-2.5 border-y border-slate-100 py-3.5 text-sm">
          <div className="flex items-center justify-between text-slate-700">
            <dt>Producto</dt>
            <dd className="font-medium">
              {formatCopFromCents(transaction.productAmountInCents)}
            </dd>
          </div>

          <div className="flex items-center justify-between text-slate-700">
            <dt>Tarifa base</dt>
            <dd className="font-medium">
              {formatCopFromCents(transaction.baseFeeInCents)}
            </dd>
          </div>

          <div className="flex items-center justify-between text-slate-700">
            <dt>Envío</dt>
            <dd className="font-medium">
              {formatCopFromCents(transaction.deliveryFeeInCents)}
            </dd>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
            <dt>Total a pagar</dt>
            <dd>{formatCopFromCents(transaction.totalAmountInCents)}</dd>
          </div>
        </dl>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={onConfirmAndPay}
          disabled={isProcessing}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Procesando pago seguro...</span>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Confirmar y Pagar</span>
            </>
          )}
        </button>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Tokenización directa en Sandbox · Sin exponer datos sensibles</span>
        </p>
      </div>
    </div>
  );
}
