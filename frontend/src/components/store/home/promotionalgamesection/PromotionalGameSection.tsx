import classes from "./PromotionalGameSection.module.css";
import { Link } from "react-router";
import DOMPurify from "dompurify";
import { useCart } from "@/context/useCart";
import { useAdicionarAoCarrinho } from "@/hooks/useAdicionarAoCarrinho";
import { useBestOffers } from "@/hooks/useBestOffers";
import { useBiblioteca } from "@/hooks/useBiblioteca";
import type { SyntheticEvent } from "react";

export function PromotionalGameSection() {
  const { offers } = useBestOffers();
  const { verify } = useCart();
  const { tem } = useBiblioteca();
  const adicionarAoCarrinho = useAdicionarAoCarrinho();

  const game = offers[0] ?? null;

  if (!game) return null;

  const noCarrinho = verify(game.id);
  const naBiblioteca = tem(game.id);

  const imgUrl2x = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/library_hero_2x.jpg`;
  const imgUrlFallback = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/library_hero.jpg`;

  const handleImageError = (event: SyntheticEvent<HTMLImageElement>) => {
    event.currentTarget.src = imgUrlFallback;
    event.currentTarget.onerror = null;
  };

  return (
    <section className={classes.promotionalGameSection}>
      <div className={classes.promotionalBannerContainer}>
        <img
          className={classes.promotionalBanner}
          src={imgUrl2x}
          alt={`Banner de ${game.gameName}`}
          onError={handleImageError}
        />
        <div className={classes.promotionalBannerOverlay} aria-hidden="true" />
        <div className={classes.promotionalGameInfoContainer}>
          <span className={classes.goldButton}>DESTAQUE DA SEMANA</span>
          <h1 className={classes.promotionalGameTitle}>{game.gameName}</h1>
          <p
            className={classes.gameShortDescription}
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(game.shortDescription ?? ""),
            }}
          ></p>
          <div className={classes.genresContainer}>
            {game.tags?.map((tag) => (
              <span key={tag.id} className={classes.goldButton}>
                {tag.description}
              </span>
            ))}
          </div>
          <div className={classes.gameInfo}>
            <div className={classes.gamePriceWrapper}>
              <span className={classes.initialPrice}>
                De {game.initialPrice}
              </span>
              <span className={classes.price}>Por {game.price}</span>
            </div>
            <button
              type="button"
              disabled={naBiblioteca}
              onClick={() => adicionarAoCarrinho(game)}
              className={`${classes.addToCartButton} ${
                naBiblioteca ? classes.ownedButton : ""
              }`}
            >
              {naBiblioteca
                ? "Na biblioteca"
                : noCarrinho
                  ? "No carrinho"
                  : "Adicionar ao carrinho"}
            </button>
            <Link
              to={`/games/gamepage/${game.id}`}
              className={classes.viewDetailsButton}
            >
              Ver detalhes
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
