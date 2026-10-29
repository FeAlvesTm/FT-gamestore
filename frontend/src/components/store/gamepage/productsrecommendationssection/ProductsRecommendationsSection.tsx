import classes from "./ProductsRecommendationSection.module.css";
import { GameCard } from "./gamecard/GameCard";
import { useEffect, useState } from "react";
import {
  getBestGames,
  type GameSummary,
} from "../../../../services/gamesService";

/**
 * Quantos jogos a seção "Você também pode gostar" exibe.
 *
 * O backend devolve até 100 no catálogo, mas esta seção é uma faixa de
 * sugestões dentro da página do jogo — 100 cards aqui viraria uma parede
 * e empurraria o rodapé para muito longe.
 */
const MAX_SUGESTOES = 15;

export function ProductsRecommendationSection() {
  const [games, setGames] = useState<GameSummary[]>([]);

  useEffect(() => {
    let ativo = true;

    getBestGames()
      .then((dados) => {
        if (ativo) setGames(dados);
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  if (games.length === 0) return null;

  const sugestoes = games.slice(0, MAX_SUGESTOES);

  return (
    <section className={classes.productsRecommendationsSection}>
      <div className={classes.productsRecommendations}>
        <div className={classes.productsRecommendationsTitle}>
          <h1>Você também pode gostar</h1>
          <div></div>
        </div>
        <div className={classes.productsRecommendationsList}>
          {sugestoes.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </div>
    </section>
  );
}
