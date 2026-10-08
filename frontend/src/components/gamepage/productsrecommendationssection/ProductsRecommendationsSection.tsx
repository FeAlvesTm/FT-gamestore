import classes from "./ProductsRecommendationSection.module.css";
import { GameCard } from "./gamecard/GameCard.tsx";
import { RECOMMENDED_GAMES, type Game } from "../../../recommendedGames.tsx";

export function ProductsRecommendationSection() {
  return (
    <section className={classes.productsRecommendationsSection}>
      <div className={classes.productsRecommendations}>
        <div className={classes.productsRecommendationsTitle}>
          <h1>You may like these products</h1>
          <div></div>
        </div>
        <div className={classes.productsRecommendationsList}>
          {RECOMMENDED_GAMES.map((game: Game) => (
            <GameCard
              key={game.id}
              title={game.title}
              price={game.price}
              coverUrl={game.coverUrl}
              trailerUrl={game.trailerUrl}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
