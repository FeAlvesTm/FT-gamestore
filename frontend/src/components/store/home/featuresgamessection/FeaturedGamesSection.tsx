import classes from "./FeaturedGamesSection.module.css";
import { useEffect, useState } from "react";
import {
  getBestGames,
  type GameSummary,
} from "../../../../services/gamesService";
import { GameCard } from "../../gamepage/productsrecommendationssection/gamecard/GameCard";
import { Placeholder } from "../../../ui/Placeholder";

type Status = "carregando" | "ok" | "erro";

export function FeaturedGamesSection() {
  const [games, setGames] = useState<GameSummary[]>([]);
  const [status, setStatus] = useState<Status>("carregando");

  useEffect(() => {
    let ativo = true;

    getBestGames()
      .then((dados) => {
        if (!ativo) return;
        setGames(dados);
        setStatus("ok");
      })
      .catch(() => {
        if (!ativo) return;
        setStatus("erro");
      });

    return () => {
      ativo = false;
    };
  }, []);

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

      {status === "ok" && (
        <div className={classes.featuredGamesList}>
          {games.slice(0, 21).map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </section>
  );
}
