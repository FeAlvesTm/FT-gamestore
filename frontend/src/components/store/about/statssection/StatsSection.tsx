import classes from "./StatsSection.module.css";

export function StatsSection() {
  return (
    <section className={classes.statsSection}>
      <div className={classes.statsContainer}>
        <div className={classes.statItem}>
          <span>+500</span>
          <p>Jogos no catálogo</p>
        </div>
        <div className={classes.statItem}>
          <span>+50 mil</span>
          <p>Chaves entregues</p>
        </div>
        <div className={classes.statItem}>
          <span>4.8/5</span>
          <p>Avaliação dos clientes</p>
        </div>
        <div className={classes.statItem}>
          <span>24/7</span>
          <p>Entrega automática </p>
        </div>
      </div>
    </section>
  );
}
