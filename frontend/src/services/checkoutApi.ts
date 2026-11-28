import type { ProductItem } from '../features/products/ProductPage';

export interface CustomerInput {
  fullName: string;
  email: string;
  phone: string;
}

export interface DeliveryInput {
  address: string;
  city: string;
  department: string;
  postalCode?: string;
}

export interface CreateTransactionResponse {
  transactionId: string;
  reference: string;
  status: string;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalAmountInCents: number;
}

export interface PayTransactionResponse {
  transactionId: string;
  reference: string;
  status: 'APPROVED' | 'DECLINED' | 'ERROR';
  gatewayTransactionId: string | null;
  deliveryStatus: 'ASSIGNED' | 'CANCELLED';
  updatedStock: number | null;
  cardBrand: string | null;
  cardLastFour: string | null;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

export async function fetchProductsApi(): Promise<ProductItem[]> {
  const res = await fetch(`${API_BASE_URL}/products`);
  if (!res.ok) {
    throw new Error('No se pudieron cargar los productos');
  }
  return (await res.json()) as ProductItem[];
}

export async function fetchProductByIdApi(id: string): Promise<ProductItem> {
  const res = await fetch(`${API_BASE_URL}/products/${id}`);
  if (!res.ok) {
    throw new Error('No se pudo cargar el producto');
  }
  return (await res.json()) as ProductItem;
}

export async function createPendingTransactionApi(payload: {
  productId: string;
  quantity: number;
  customer: CustomerInput;
  delivery: DeliveryInput;
}): Promise<CreateTransactionResponse> {
  const res = await fetch(`${API_BASE_URL}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(
      errBody?.message || 'No se pudo crear la transacción pendiente',
    );
  }
  return (await res.json()) as CreateTransactionResponse;
}

export async function payTransactionApi(
  transactionId: string,
  payload: { cardToken: string; installments: number },
): Promise<PayTransactionResponse> {
  const res = await fetch(`${API_BASE_URL}/transactions/${transactionId}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(errBody?.message || 'Error al procesar el pago');
  }
  return (await res.json()) as PayTransactionResponse;
}

export async function fetchTransactionStatusApi(
  transactionId: string,
): Promise<{ id: string; reference: string; status: string }> {
  const res = await fetch(`${API_BASE_URL}/transactions/${transactionId}`);
  if (!res.ok) {
    throw new Error('No se pudo consultar el estado de la transacción');
  }
  return (await res.json()) as { id: string; reference: string; status: string };
}