import classes from "./GamesWrapper.module.css";
import { Link } from "react-router";
import { Check, ShoppingCart } from "lucide-react";
import type { GameSummary } from "../../../../services/gamesService";
import { useUser } from "@/context/useUser";

interface GamesWrapperProps {
  jogosDaPagina: GameSummary[];
  carrinho: number[];
  alternarCarrinho: (jogo: GameSummary) => void;
}

export function GamesWrapper({
  jogosDaPagina,
  carrinho,
  alternarCarrinho,
}: GamesWrapperProps) {
  const { user } = useUser();

  return (
    <div className={classes.catalogGamesWrapper}>
      {jogosDaPagina.map((jogo) => {
        const noCarrinho = carrinho.includes(jogo.id);
        return (
          <Link
            key={jogo.id}
            to={`/games/gamepage/${jogo.id}`}
            className={classes.gamecard}
          >
            <div className={classes.cardImageContainer}>
              {jogo.discountPercent > 0 && (
                <span className={classes.promoBadge}>
                  -{jogo.discountPercent}%
                </span>
              )}
              <img src={jogo.headerImage} alt={`Capa de ${jogo.gameName}`} />
            </div>

            <div className={classes.gameInfoWrapper}>
              <div className={classes.gameInfo}>
                <h1>{jogo.gameName}</h1>
                <p>
                  {jogo.tags
                    .slice(0, 2)
                    .map((t) => t.description)
                    .join(" · ")}
                </p>
              </div>
              <div className={classes.gamePrice}>
                {jogo.discountPercent > 0 && <p>{jogo.initialPrice}</p>}
                <span>{jogo.price}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                alternarCarrinho(jogo);
              }}
              className={
                !user
                  ? classes.addToCartButton
                  : noCarrinho
                    ? classes.inCartButton
                    : classes.addToCartButton
              }
            >
              {!user ? (
                <>Entre para comprar</>
              ) : noCarrinho ? (
                <>
                  <Check /> No carrinho
                </>
              ) : (
                <>
                  <ShoppingCart /> Adicionar ao carrinho
                </>
              )}
            </button>
          </Link>
        );
      })}
    </div>
  );
}
