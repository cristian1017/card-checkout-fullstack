import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Store,
  RotateCcw,
  Truck,
} from 'lucide-react';
import type { PayTransactionResponse } from '../../services/checkoutApi';

interface TransactionResultViewProps {
  result: PayTransactionResponse | null;
  errorFallback?: string | null;
  onRetryPayment?: () => void;
  onBackToStore: () => void;
}

export function TransactionResultView({
  result,
  errorFallback = null,
  onRetryPayment,
  onBackToStore,
}: TransactionResultViewProps) {
  const status = result?.status ?? 'ERROR';
  const isApproved = status === 'APPROVED';
  const isDeclined = status === 'DECLINED';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center overflow-x-hidden bg-slate-50 px-4 py-6 text-slate-900">
      <section
        aria-live="polite"
        className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex flex-col items-center text-center">
          {isApproved && (
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
          )}

          {isDeclined && (
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <XCircle className="h-8 w-8" aria-hidden="true" />
            </div>
          )}

          {!isApproved && !isDeclined && (
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-8 w-8" aria-hidden="true" />
            </div>
          )}

          <span
            className={`rounded-full px-3 py-1 text-xs font-bold tracking-wide ${
              isApproved
                ? 'bg-emerald-50 text-emerald-700'
                : isDeclined
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-rose-50 text-rose-700'
            }`}
          >
            {status}
          </span>

          <h1 className="mt-2.5 text-xl font-extrabold text-slate-900">
            {isApproved
              ? '¡Pago aprobado!'
              : isDeclined
                ? 'Pago rechazado'
                : 'No se pudo completar el pago'}
          </h1>

          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {isApproved
              ? 'Tu transacción fue aprobada y el envío ha sido programado.'
              : isDeclined
                ? 'La entidad o pasarela rechazó el cobro. Puedes reintentar o volver a la tienda.'
                : errorFallback ||
                  'Ocurrió un inconveniente al procesar o consultar la transacción.'}
          </p>
        </div>

        <div className="mb-5 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
          {result?.reference && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Referencia</span>
              <span className="font-mono font-semibold text-slate-900">
                {result.reference}
              </span>
            </div>
          )}

          {result?.transactionId && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">ID Transacción</span>
              <span className="truncate font-mono font-semibold text-slate-900">
                {result.transactionId}
              </span>
            </div>
          )}

          {result?.deliveryStatus && (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                Entrega
              </span>
              <span className="font-semibold text-slate-900">
                {result.deliveryStatus === 'ASSIGNED'
                  ? 'Asignada'
                  : 'Cancelada'}
              </span>
            </div>
          )}

          {result?.cardLastFour && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Tarjeta</span>
              <span className="font-semibold text-slate-900">
                {result.cardBrand ? `${result.cardBrand} · ` : ''}••••{' '}
                {result.cardLastFour}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          {!isApproved && onRetryPayment && (
            <button
              type="button"
              onClick={onRetryPayment}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-base font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reintentar pago</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToStore}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-indigo-700"
          >
            <Store className="h-5 w-5" aria-hidden="true" />
            <span>Volver a la tienda</span>
          </button>
        </div>
      </section>
    </main>
  );
}