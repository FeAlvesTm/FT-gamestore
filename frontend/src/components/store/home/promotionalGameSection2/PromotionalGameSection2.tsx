import classes from "./PromotionalGameSection2.module.css";
import type { GameSummary } from "@/services/gamesService";
import { useCart } from "@/context/useCart";
import { useAdicionarAoCarrinho } from "@/hooks/useAdicionarAoCarrinho";
import { useBiblioteca } from "@/hooks/useBiblioteca";

const DESTAQUE: GameSummary = {
  id: 2322010,
  gameName: "God of War Ragnarök",
  headerImage:
    "https://cdn.akamai.steamstatic.com/steam/apps/2322010/header.jpg",
  price: "R$ 299,99",
  initialPrice: "R$ 299,99",
  discountPercent: 0,
  trailerUrl: "",
  tags: [],
};

export function PromotionalGameSection2() {
  const { verify } = useCart();
  const { tem } = useBiblioteca();
  const adicionarAoCarrinho = useAdicionarAoCarrinho();
  const noCarrinho = verify(DESTAQUE.id);
  const naBiblioteca = tem(DESTAQUE.id);

  return (
    <section className={classes.promotionalGameSection2}>
      <div className={classes.promotionalBannerContainer2}>
        <img
          className={classes.bannerImage2}
          src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2322010/library_hero_2x.jpg"
          alt="Banner de God of War Ragnarök"
        />
        <div className={classes.bannerInfo}>
          <h2>God Of War Ragnarök</h2>
          <h1>A fúria de um pai. O destino de um filho.</h1>
          <p>
            Empunhe o Machado Leviatã e viaje pelos Nove Reinos enquanto as
            forças de Asgard se preparam para a guerra profetizada. Kratos e
            Atreus devem escolher entre a própria segurança e o destino dos
            mundos.
          </p>
          <button
            type="button"
            disabled={naBiblioteca}
            onClick={() => adicionarAoCarrinho(DESTAQUE)}
            className={`${classes.addToCartButton} ${
              naBiblioteca ? classes.ownedButton : ""
            }`}
          >
            {naBiblioteca
              ? "Na biblioteca"
              : noCarrinho
                ? "No carrinho"
                : "Comprar por R$ 299,99"}
          </button>
        </div>
      </div>
    </section>
  );
}
