import classes from "./WeekOffersSection.module.css";
import { useEffect, useState } from "react";
import {
  getBestOffers,
  type GameOffer,
} from "../../../../services/gamesService";
import { WeekOfferGameCard } from "./WeekOfferGamecard";
import { Placeholder } from "../../../ui/Placeholder";

type Status = "carregando" | "ok" | "erro";

export function WeekOffersSection() {
  const [games, setGames] = useState<GameOffer[]>([]);
  const [status, setStatus] = useState<Status>("carregando");

  useEffect(() => {
    let ativo = true;

    getBestOffers()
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

  const ofertas = games.filter((game) => game.discountPercent > 0).slice(0, 8);

  return (
    <section className={classes.weekOffersSection}>
      <div className={classes.weekOffersWrapper}>
        <div className={classes.weekOffersTitleContainer}>
          <h1 className={classes.weekOffersTitle}>Ofertas Da Semana</h1>
        </div>

        {status === "carregando" && (
          <Placeholder titulo="Carregando ofertas..." carregando />
        )}
        {status === "erro" && (
          <Placeholder
            titulo="Não foi possível carregar as ofertas."
            detalhe="Tente novamente mais tarde"
          />
        )}

        {status === "ok" && (
          <div className={classes.weekOffersContainer}>
            {ofertas.map((game) => (
              <WeekOfferGameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
