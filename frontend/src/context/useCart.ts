import { useContext } from "react";
import { CartContext } from "./CartContext";

export function useCart() {
  const ctx = useContext(CartContext);

  if (!ctx) {
    throw new Error("useCart precisa estar dentro de <CartProvider>");
  }
  return ctx;
}
