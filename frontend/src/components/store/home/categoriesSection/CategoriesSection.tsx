import classes from "./CategoriesSection.module.css";

import {
  Swords,
  Compass,
  Sword,
  Ghost,
  Gamepad2,
  Sparkles,
} from "lucide-react";

const categorias = [
  { nome: "Ação", Icone: Swords },
  { nome: "Aventura", Icone: Compass },
  { nome: "RPG", Icone: Sword },
  { nome: "Terror", Icone: Ghost },
  { nome: "Indie", Icone: Gamepad2 },
  { nome: "Mundo Aberto", Icone: Sparkles },
];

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
          {categorias.map(({ nome, Icone }) => (
            <div key={nome} className={classes.categoryCard}>
              <Icone className={`${classes.goldText} ${classes.cardIcon}`} />
              <h1>{nome}</h1>
              {/* TODO: substituir por contagem real quando houver endpoint de categorias */}
              <p>Ver jogos</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
