import classes from "./AboutPageHeader.module.css";

export function AboutPageHeader() {
  return (
    <section className={classes.aboutPageHeader}>
      <div className={classes.headerTitleWrapper}>
        <h1 className={classes.headerTitle}>Feita por gamers,</h1>
        <span className={classes.goldText}>para gamers.</span>
      </div>
      <p>
        A FT Gamestore nasceu da vontade de comprar jogos sem complicação: preço
        justo, chave na hora e alguém do outro lado que entende do assunto.
      </p>
    </section>
  );
}
