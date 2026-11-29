import { runtimeEnv } from "../config/runtimeEnv";

export interface TokenizeCardPayload {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  cardHolder: string;
}

interface SandboxTokenResponse {
  data?: {
    id?: string;
    brand?: string;
    last_four?: string;
  };
}

export async function tokenizeCardInSandbox(
  payload: TokenizeCardPayload,
): Promise<{ token: string; brand: string | null; lastFour: string | null }> {
  const baseUrl = runtimeEnv.VITE_SANDBOX_GATEWAY_URL;
  const publicKey = runtimeEnv.VITE_PAYMENT_PUBLIC_KEY;

  if (!baseUrl) {
    throw new Error("Falta configurar VITE_SANDBOX_GATEWAY_URL");    
  }

  if (!publicKey) {
    throw new Error("Falta configurar VITE_PAYMENT_PUBLIC_KEY");
  }

  const response = await fetch(`${baseUrl}/tokens/cards`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${publicKey}`,
    },
    body: JSON.stringify({
      number: payload.number.replace(/\s+/g, ""),
      cvc: payload.cvc,
      exp_month: payload.expMonth.padStart(2, "0"),
      exp_year: payload.expYear.slice(-2),
      card_holder: payload.cardHolder.trim(),
    }),
  });

  if (!response.ok) {
    throw new Error("No fue posible tokenizar la tarjeta en Sandbox");
  }

  const json = (await response.json()) as SandboxTokenResponse;
  const token = json.data?.id;

  if (!token) {
    throw new Error("La respuesta de tokenización no incluyó un token válido");
  }

  return {
    token,
    brand: json.data?.brand ?? null,
    lastFour:
      json.data?.last_four ?? payload.number.replace(/\D/g, "").slice(-4),
  };
}
