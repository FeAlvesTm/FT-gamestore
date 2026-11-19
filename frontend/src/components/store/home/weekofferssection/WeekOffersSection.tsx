import classes from "./WeekOffersSection.module.css";
import { WeekOfferGameCard } from "./WeekOfferGamecard";
import { Placeholder } from "../../../ui/Placeholder";
import { useBestOffers } from "@/hooks/useBestOffers";

export function WeekOffersSection() {
  const { offers, status } = useBestOffers();

  const ofertas = offers.filter((game) => game.discountPercent > 0).slice(0, 8);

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

        {status === "pronto" && (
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
