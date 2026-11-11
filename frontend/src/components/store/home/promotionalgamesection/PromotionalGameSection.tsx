import classes from "./PromotionalGameSection.module.css";
import { useEffect, useState, type SyntheticEvent } from "react";
import { Link } from "react-router";
import {
  getBestOffers,
  type GameOffer,
} from "../../../../services/gamesService";
import DOMPurify from "dompurify";
import { useCart } from "@/context/useCart";
import { useAdicionarAoCarrinho } from "@/hooks/useAdicionarAoCarrinho";

export function PromotionalGameSection() {
  const [game, setGame] = useState<GameOffer | null>(null);
  const { verify } = useCart();
  const adicionarAoCarrinho = useAdicionarAoCarrinho();

  useEffect(() => {
    let ativo = true;

    getBestOffers()
      .then((data) => {
        // `data[0]` pode não existir: o backend devolve [] quando todas as
        // ofertas foram descartadas (Steam indisponível, sem desconto ativo,
        // ou bloqueio de rate limit). Sem o `?? null` e sem guarda, ler
        // `.shortDescription` de undefined quebra o efeito.
        if (ativo) setGame(data[0] ?? null);
      })
      .catch((err) => console.error("Erro ao carregar destaque:", err));

    return () => {
      ativo = false;
    };
  }, []);

  // Sem jogo carregado não há como montar a URL: renderizar agora
  // geraria uma requisição para ".../apps/undefined/library_hero_2x.jpg"
  if (!game) return null;

  const noCarrinho = verify(game.id);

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
              onClick={() => adicionarAoCarrinho(game)}
              className={classes.addToCartButton}
            >
              {noCarrinho ? "No carrinho" : "Adicionar ao carrinho"}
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
