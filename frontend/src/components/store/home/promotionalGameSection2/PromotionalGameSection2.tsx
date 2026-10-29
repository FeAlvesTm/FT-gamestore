import classes from "./PromotionalGameSection2.module.css";

export function PromotionalGameSection2() {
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
          <a className={classes.addToCartButton}>Comprar por R$ 299,99</a>
        </div>
      </div>
    </section>
  );
}
