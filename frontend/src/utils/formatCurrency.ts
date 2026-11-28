export function formatCopFromCents(amountInCents: number): string {
  const safeCents = Number.isFinite(amountInCents) ? amountInCents : 0;
  const pesos = Math.round(safeCents / 100);
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(pesos);
}