import classes from "./ProductsRecommendationSection.module.css";
import { GameCard } from "./gamecard/GameCard";
import { useBestGames } from "@/hooks/useBestGames";

const MAX_SUGESTOES = 15;

export function ProductsRecommendationSection() {
  const { games } = useBestGames();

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
