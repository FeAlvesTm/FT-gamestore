import classes from "./GameBanner.module.css";

export function GameBanner() {
  const banner =
    "https://cdn.cloudflare.steamstatic.com/steam/apps/1593500/library_hero.jpg";

  return (
    <section className={classes.gameBanner}>
      <img src={banner} />
    </section>
  );
}
