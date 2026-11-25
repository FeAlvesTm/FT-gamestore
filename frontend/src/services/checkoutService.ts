import { api } from "./api";

export interface CheckoutResponse {
  checkoutUrl: string;
  codigo: string;
}

interface CheckoutItems {
  id: number;
  gameName: string;
  price: number;
  headerImage: string;
}

export async function createCheckout(
  items: CheckoutItems[],
): Promise<CheckoutResponse> {
  const { data } = await api.post<CheckoutResponse>("/orders/createOrder", {
    items,
  });

  return data;
}

export interface StatusPedido {
  codigo: string;
  status: "pago" | "pendente" | "recusado";
}

export async function getOrderStatus(codigo: string): Promise<StatusPedido> {
  const { data } = await api.get<StatusPedido>(
    `/orders/status/${encodeURIComponent(codigo)}`,
  );

  return data;
}
