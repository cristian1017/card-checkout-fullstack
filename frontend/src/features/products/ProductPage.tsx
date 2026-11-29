import { useMemo } from "react";
import { ShoppingBag, ShieldCheck, Package } from "lucide-react";
import { CardBrandBadge } from "../../components/CardBrandBadge";

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  stock: number;
  imageUrl: string;
}

interface ProductPageProps {
  products: ProductItem[];
  quantitiesByProductId: Record<string, number>;
  isLoading?: boolean;
  errorMessage?: string | null;
  onQuantityChange: (productId: string, nextQuantity: number) => void;
  onPayWithCreditCard: (product: ProductItem) => void;
}

function formatCopPreview(amountInCents: number): string {
  const pesos = Math.round(amountInCents / 100);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(pesos);
}

export function ProductPage({
  products,
  quantitiesByProductId,
  isLoading = false,
  errorMessage = null,
  onQuantityChange,
  onPayWithCreditCard,
}: ProductPageProps) {
  const sortedProducts = useMemo(
    () =>
      [...products].sort((a, b) =>
        a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
      ),
    [products],
  );

  if (isLoading) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-md bg-slate-50 px-4 py-6">
        <div className="space-y-4">
          {[1, 2].map((skeletonKey) => (
            <div
              key={skeletonKey}
              className="animate-pulse space-y-4 rounded-2xl bg-white p-4 shadow-sm"
            >
              <div className="aspect-[4/3] w-full rounded-xl bg-slate-200" />
              <div className="h-6 w-2/3 rounded bg-slate-200" />
              <div className="h-4 w-full rounded bg-slate-200" />
              <div className="h-12 w-full rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center bg-slate-50 px-4 py-6">
        <div className="w-full rounded-2xl border border-rose-200 bg-white p-5 text-center shadow-sm">
          <p className="text-base font-semibold text-rose-700">
            {errorMessage}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-md overflow-x-hidden bg-slate-50 px-4 py-5 text-slate-900 md:max-w-3xl">
      <header className="mb-4 flex items-center justify-between">
        <span className="text-sm font-bold tracking-tight text-slate-900">
          Checkout Store
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Sandbox Seguro
        </span>
      </header>

      {sortedProducts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
          No hay productos disponibles en este momento.
        </div>
      ) : (
        <section
          aria-label="Catálogo de productos"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {sortedProducts.map((product, index) => {
            const isOutOfStock = product.stock <= 0;
            const quantity = Math.min(
              Math.max(1, quantitiesByProductId[product.id] ?? 1),
              Math.max(1, product.stock),
            );

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="relative aspect-[3/2] w-full overflow-hidden bg-slate-100">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    loading={index === 0 ? "eager" : "lazy"}
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="absolute top-3 left-3">
                    {isOutOfStock ? (
                      <span className="inline-flex items-center rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white shadow">
                        Agotado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-800 shadow">
                        <Package
                          className="h-3.5 w-3.5 text-indigo-600"
                          aria-hidden="true"
                        />
                        {product.stock} disponibles
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-3 p-3">
                  <div className="space-y-1">
                    <h1 className="text-lg font-bold leading-snug text-slate-900">
                      {product.name}
                    </h1>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Precio unitario
                      </span>
                      <span className="text-lg font-extrabold text-slate-900">
                        {formatCopPreview(product.priceInCents)}
                      </span>
                    </div>

                    {!isOutOfStock && product.stock > 1 && (
                      <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2">
                        <label
                          htmlFor={`product-quantity-${product.id}`}
                          className="text-sm font-medium text-slate-700"
                        >
                          Cantidad
                        </label>
                        <select
                          id={`product-quantity-${product.id}`}
                          value={quantity}
                          onChange={(e) =>
                            onQuantityChange(product.id, Number(e.target.value))
                          }
                          className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 focus:border-indigo-600 focus:outline-none"
                        >
                          {Array.from(
                            { length: product.stock },
                            (_, idx) => idx + 1,
                          ).map((num) => (
                            <option key={num} value={num}>
                              {num}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Tarjetas aceptadas</span>
                      <div className="flex items-center gap-1.5">
                        <CardBrandBadge brand="VISA" />
                        <CardBrandBadge brand="MASTERCARD" />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => onPayWithCreditCard(product)}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                    >
                      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                      <span>
                        {isOutOfStock
                          ? "Sin stock disponible"
                          : "Pay with credit card"}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
