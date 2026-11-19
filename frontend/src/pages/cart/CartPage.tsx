import { Link } from "react-router";
import { Trash2 } from "lucide-react";
import classes from "./CartPage.module.css";
import { Layout } from "../layout/Layout";
import { useCart } from "@/context/useCart";
import { formatarBRL } from "@/lib/preco";
import { Placeholder } from "@/components/ui/Placeholder";
import { useState } from "react";
import { createCheckout } from "../../services/checkoutService";

export function CartPage() {
  const [sending, setSending] = useState(false);
  const [errorCheckout, setErrorCheckout] = useState("");

  const { items, total, quantity, removeGame, clean } = useCart();

  const checkout = async () => {
    setSending(true);
    setErrorCheckout("");

    try {
      const { checkoutUrl } = await createCheckout(
        items.map((i) => ({
          id: i.id,
          gameName: i.gameName,
          price: i.price,
          headerImage: i.headerImage,
        })),
      );

      clean();
      window.location.assign(checkoutUrl);
    } catch {
      setErrorCheckout("Não foi possível iniciar o pagamento.");
      setSending(false);
    }
  };

  const economia = items.reduce(
    (soma, item) => soma + (item.originalPrice - item.price),
    0,
  );

  return (
    <Layout>
      <main className={classes.cartPage}>
        <div className={classes.titulo}>
          <h1>Meu carrinho</h1>
          <p>
            {quantity === 0
              ? "Nenhum item"
              : `${quantity} ${quantity === 1 ? "jogo" : "jogos"}`}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="mt-12">
            <Placeholder
              titulo="Seu carrinho está vazio"
              detalhe="Explore o catálogo e adicione jogos"
              className="min-h-[400px]"
            />
            <div className="mt-8 flex justify-center">
              <Link
                to="/catalog"
                className="rounded-md border border-[#d4af37] px-6 py-3 font-montserrat text-sm font-semibold uppercase tracking-wider text-[#d4af37] no-underline transition-colors hover:bg-[#d4af37] hover:text-black"
              >
                Ir para o catálogo
              </Link>
            </div>
          </div>
        ) : (
          <div className={classes.conteudo}>
            <ul className={classes.lista}>
              {items.map((item) => (
                <li key={item.id} className={classes.item}>
                  <img
                    src={item.headerImage}
                    alt={`Capa de ${item.gameName}`}
                  />

                  <div className={classes.info}>
                    <h2>{item.gameName}</h2>
                    <p>
                      {item.discount > 0
                        ? `Desconto de ${item.discount}%`
                        : "Preço integral"}
                    </p>
                  </div>

                  <div className={classes.precos}>
                    {item.discount > 0 && (
                      <span className={classes.precoOriginal}>
                        {formatarBRL(item.originalPrice)}
                      </span>
                    )}
                    <span className={classes.preco}>
                      {formatarBRL(item.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeGame(item.id)}
                    className={classes.remover}
                    aria-label={`Remover ${item.gameName}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>

            <aside className={classes.resumo}>
              <h2 className={classes.resumoTitulo}>Resumo</h2>

              <div className={classes.linha}>
                <span>Itens</span>
                <span>{quantity}</span>
              </div>

              {economia > 0 && (
                <div className={classes.linha}>
                  <span>Economia</span>
                  <span className="text-[#25DE6A]">
                    {formatarBRL(economia)}
                  </span>
                </div>
              )}

              <div className={classes.linhaTotal}>
                <span>Total</span>
                <strong>{formatarBRL(total)}</strong>
              </div>

              <button
                type="button"
                onClick={checkout}
                disabled={sending}
                className={classes.finalizar}
              >
                {sending ? "Abrindo pagamento..." : "Finalizar compra"}
              </button>

              {errorCheckout && (
                <p className={classes.aviso}>{errorCheckout}</p>
              )}

              <button type="button" onClick={clean} className={classes.limpar}>
                Esvaziar carrinho
              </button>
            </aside>
          </div>
        )}
      </main>
    </Layout>
  );
}
