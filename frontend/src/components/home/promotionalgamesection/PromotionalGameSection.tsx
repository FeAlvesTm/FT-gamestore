import classes from "./promotionalGameSection.module.css";

export function PromotionalGameSection() {
  return (
    <section className={classes.promotionalGameSection}>
      <div className={classes.promotionalBannerContainer}>
        <img
          className={classes.promotionalBanner}
          src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/library_hero_2x.jpg"
          alt=""
        />
        <div className={classes.promotionalBannerOverlay} aria-hidden="true" />
        <div className={classes.promotionalGameInfoContainer}>
          <span className={classes.goldButton}>DESTAQUE DA SEMANA</span>
          <h1 className={classes.promotionalGameTitle}>Resident Evil 4</h1>
          <p className={classes.gameShortDescription}>
            Sobrevivência é apenas o começo. Seis anos se passaram desde o
            desastre biológico em Raccoon City. Leon S. Kennedy, um dos
            sobreviventes, segue o rastro da raptada filha do presidente até uma
            vila europeia isolada, onde há algo terrivelmente errado com os
            habitantes.
          </p>
          <div className={classes.genresContainer}>
            <span className={classes.goldButton}>Ação</span>
            <span className={classes.goldButton}>Aventura</span>
            <span className={classes.goldButton}>RPG</span>
          </div>
          <div className="flex flex-wrap gap-10 items-center">
            <span className="font-normal text-4xl"> R$ 199,99</span>
            <a className={classes.addToCartButton}>Adicionar ao carrinho</a>
            <a className={classes.viewDetailsButton}>Ver detalhes</a>
          </div>
        </div>
      </div>
    </section>
  );
}
