import classes from "./ValuesSection.module.css";
import { Heart, Eye, UsersRound, Trophy } from "lucide-react";

export function ValuesSection() {
  return (
    <section className={classes.valuesSection}>
      <div className={classes.valuesContent}>
        <div className={classes.valuesTitle}>
          <h1>Nossos Valores</h1>
        </div>
        <div className={classes.valuesWrapper}>
          <div className={classes.valueItem}>
            <div className={classes.valueIconWrapper}>
              <Heart className={classes.valueItemIcon} />
            </div>
            <div className={classes.valueItemContent}>
              <h1>Paixão por jogos</h1>
              <p>
                Cada jogo do catálogo é escolhido por quem joga. Se a gente não
                indicaria para um amigo, não está aqui.
              </p>
            </div>
          </div>
          <div className={classes.valueItem}>
            <div className={classes.valueIconWrapper}>
              <Eye className={classes.valueItemIcon} />
            </div>
            <div className={classes.valueItemContent}>
              <h1>Transparência</h1>
              <p>
                Preço final sem surpresa, informações completas e reviews reais
                para você decidir com segurança.
              </p>
            </div>
          </div>
          <div className={classes.valueItem}>
            <div className={classes.valueIconWrapper}>
              <UsersRound className={classes.valueItemIcon} />
            </div>
            <div className={classes.valueItemContent}>
              <h1>Comunidade</h1>
              <p>
                Ouvimos nossos jogadores. Sugestões da comunidade viram
                promoções, novidades e melhorias na loja.
              </p>
            </div>
          </div>
          <div className={classes.valueItem}>
            <div className={classes.valueIconWrapper}>
              <Trophy className={classes.valueItemIcon} />
            </div>
            <div className={classes.valueItemContent}>
              <h1>Excelência</h1>
              <p>
                Da navegação ao pós-venda, buscamos uma experiência digna de
                platina em cada detalhe.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
