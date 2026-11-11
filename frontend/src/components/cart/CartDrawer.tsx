import { useEffect } from "react";
import { Link } from "react-router";
import { X, Trash2 } from "lucide-react";
import classes from "./CartDrawer.module.css";
import { useCart } from "@/context/useCart";
import { formatarBRL } from "@/lib/preco";

export function CartDrawer() {
  const { items, total, cartActive, hideCart, removeGame } = useCart();

  useEffect(() => {
    if (!cartActive) return;

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") hideCart();
    };

    window.addEventListener("keydown", aoTeclar);

    return () => window.removeEventListener("keydown", aoTeclar);
  }, [cartActive, hideCart]);

  return (
    <>
      <div
        className={`${classes.overlay} ${cartActive ? classes.overlayAberto : ""}`}
        onClick={hideCart}
        aria-hidden="true"
      />

      <aside
        className={`${classes.drawer} ${cartActive ? classes.drawerAberto : ""}`}
        aria-label="Carrinho"
        aria-hidden={!cartActive}
      >
        <header className={classes.header}>
          <h2>Seu carrinho</h2>
          <button
            type="button"
            onClick={hideCart}
            className={classes.fechar}
            aria-label="Fechar carrinho"
          >
            <X size={18} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className={classes.vazio}>
            <p className={classes.vazioTitulo}>Seu carrinho está vazio</p>
            <p>Adicione jogos pelo catálogo para vê-los aqui.</p>
          </div>
        ) : (
          <ul className={classes.lista}>
            {items.map((item) => (
              <li key={item.id} className={classes.item}>
                <img
                  src={item.headerImage}
                  alt={`Capa de ${item.gameName}`}
                />

                <div className={classes.info}>
                  <p>{item.gameName}</p>
                  <span>{formatarBRL(item.price)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => removeGame(item.id)}
                  className={classes.remover}
                  aria-label={`Remover ${item.gameName}`}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <footer className={classes.footer}>
          <div className={classes.total}>
            <span>Total</span>
            <strong>{formatarBRL(total)}</strong>
          </div>

          <Link
            to="/cart"
            className={classes.finalizar}
            onClick={hideCart}
            aria-disabled={items.length === 0}
          >
            {items.length === 0 ? "Carrinho vazio" : "Ver carrinho e finalizar"}
          </Link>
        </footer>
      </aside>
    </>
  );
}
