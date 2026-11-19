import { api } from "./api";

export interface UserOrders {
  codigo: string;
  total_cents: number;
  status: string;
  created_at: string;
}

export interface LibraryGame {
  appid: number;
  game_name: string;
  header_image: string | null;
  price_cents: number;
  created_at: string;
}

export async function getUserOrders() {
  const { data } = await api.get<UserOrders[]>("/orders/userOrders");
  return data;
}

export async function getLibrary(): Promise<LibraryGame[]> {
  const { data } = await api.get<LibraryGame[]>("/orders/library");
  return data;
}
