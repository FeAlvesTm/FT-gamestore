import classes from "./CategoriesSection.module.css";

import {
  Swords,
  Compass,
  Sword,
  Ghost,
  Gamepad2,
  Sparkles,
} from "lucide-react";

export function CategoriesSection() {
  return (
    <section className={classes.categoriesSection}>
      <div className={classes.categoriesContainer}>
        <div className={classes.categoryTitleContainer}>
          <h1 className={classes.categoryTitle}>
            Jogos de todas as categorias!
          </h1>
        </div>

        <div className={classes.categoriesCardsContainer}>
          <div className={classes.categoryCard}>
            <Swords className={`${classes.goldText} ${classes.cardIcon}`} />
            <h1>Ação</h1>
            <p>128 jogos</p>
          </div>
          <div className={classes.categoryCard}>
            <Compass className={`${classes.goldText} ${classes.cardIcon}`} />
            <h1>Ação</h1>
            <p>128 jogos</p>
          </div>
          <div className={classes.categoryCard}>
            <Sword className={`${classes.goldText} ${classes.cardIcon}`} />
            <h1>Ação</h1>
            <p>128 jogos</p>
          </div>
          <div className={classes.categoryCard}>
            <Ghost className={`${classes.goldText} ${classes.cardIcon}`} />
            <h1>Ação</h1>
            <p>128 jogos</p>
          </div>
          <div className={classes.categoryCard}>
            <Gamepad2 className={`${classes.goldText} ${classes.cardIcon}`} />
            <h1>Ação</h1>
            <p>128 jogos</p>
          </div>
          <div className={classes.categoryCard}>
            <Sparkles className={`${classes.goldText} ${classes.cardIcon}`} />
            <h1>Ação</h1>
            <p>128 jogos</p>
          </div>
        </div>
      </div>
    </section>
  );
}
