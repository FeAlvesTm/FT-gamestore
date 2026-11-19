import { api } from "./api";

export interface CheckoutResponse {
  checkoutUrl: string;
  orderId: string;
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
