import { ShoppingCart } from "lucide-react";
import classes from "./CartBadge.module.css";
import { useCart } from "@/context/useCart";

export function CartBadge() {
  const { quantity, showCart } = useCart();

  return (
    <button
      type="button"
      onClick={showCart}
      className={classes.badge}
      aria-label={`Abrir carrinho com ${quantity} itens`}
    >
      <ShoppingCart size={18} />
      {quantity > 0 && <span className={classes.contador}>{quantity}</span>}
    </button>
  );
}
