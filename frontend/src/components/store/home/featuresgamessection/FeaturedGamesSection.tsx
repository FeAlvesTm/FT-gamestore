import classes from "./FeaturedGamesSection.module.css";
import { GameCard } from "../../gamepage/productsrecommendationssection/gamecard/GameCard";
import { Placeholder } from "../../../ui/Placeholder";
import { useBestGames } from "@/hooks/useBestGames";

export function FeaturedGamesSection() {
  const { games, status } = useBestGames();

  return (
    <section className={classes.featuredGamesSection}>
      <div className={classes.featuredGamesTitle}>
        <h1>Jogos em destaque</h1>
      </div>

      {status === "carregando" && (
        <Placeholder titulo="Carregando destaques..." carregando />
      )}
      {status === "erro" && (
        <Placeholder
          titulo="Não foi possível carregar os destaques."
          detalhe="Tente novamente mais tarde"
        />
      )}

      {status === "pronto" && (
        <div className={classes.featuredGamesList}>
          {games.slice(0, 21).map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </section>
  );
}
