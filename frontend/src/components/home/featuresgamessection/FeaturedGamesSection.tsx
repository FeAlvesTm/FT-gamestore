import classes from "./FeaturedGamesSection.module.css";

import { GameCard } from "../../../components/gamepage/productsrecommendationssection/gamecard/GameCard";
import { RECOMMENDED_GAMES, type Game } from "../../../recommendedGames";

export function FeaturedGamesSection() {
  return (
    <section className={classes.featuredGamesSection}>
      <div className={classes.featuredGamesTitle}>
        <h1>Featured Games</h1>
      </div>
      <div className={classes.featuredGamesList}>
        {RECOMMENDED_GAMES.slice(0, 9).map((game: Game) => (
          <GameCard
            key={game.id}
            title={game.title}
            price={game.price}
            coverUrl={game.coverUrl}
            trailerUrl={game.trailerUrl}
          />
        ))}
      </div>
    </section>
  );
}
