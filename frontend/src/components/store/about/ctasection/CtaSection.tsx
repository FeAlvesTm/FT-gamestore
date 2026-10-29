import classes from "./CtaSection.module.css";
import { Link } from "react-router";

export function CtaSection() {
  return (
    <section className={classes.ctaSection}>
      <div className={classes.ctaContent}>
        <div className={classes.ctaHeader}>
          <h1>Pronto para a sua próxima aventura?</h1>
          <p>
            Explore o catálogo e encontre o jogo que vai ocupar as suas próximas
            madrugadas.
          </p>
        </div>
        <div className={classes.ctaButtons}>
          <Link to="/catalog" className={classes.ctaButton}>
            Ver Jogos
          </Link>
          <a className={classes.createAccountButton}>Criar Conta</a>
        </div>
      </div>
    </section>
  );
}
