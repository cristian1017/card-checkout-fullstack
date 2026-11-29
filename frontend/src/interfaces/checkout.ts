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
  productId?: string;
  quantity?: number;
}

export interface PayTransactionResponse {
  transactionId: string;
  reference: string;
  status: "APPROVED" | "DECLINED" | "ERROR";
  gatewayTransactionId: string | null;
  deliveryStatus: "ASSIGNED" | "CANCELLED";
  updatedStock: number | null;
  cardBrand: string | null;
  cardLastFour: string | null;
}

export interface CardFormDraft {
  number: string;
  cardHolder: string;
  expMonth: string;
  expYear: string;
  cvc: string;
  installments: number;
}

export interface SafeCardMeta {
  brand: string | null;
  lastFour: string | null;
  installments: number;
}
