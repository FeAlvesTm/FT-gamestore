import classes from "./UsersRatingsSection.module.css";

import { ProgressBar } from "./progressbar/ProgressBar.tsx";
import { Star } from "lucide-react";

export function UsersRatingsSection() {
  return (
    <section className={classes.usersRatingsSection}>
      <div className={classes.usersRatings}>
        <div className={classes.usersRatingsHeader}>
          <div className={classes.usersRatingsTitle}>
            <h1>Users reviews</h1>
            <div></div>
          </div>
        </div>
        <div className={classes.overallGameRating}>
          <div className={classes.gameReviews}>
            <div className={classes.gameScoreInfo}>
              <div className={classes.gameScoreContainer}>
                <Star className={classes.starIcon} />
                <div className={classes.gameScore}>4.5</div>
                <div className={classes.gameMaxScore}>/5</div>
              </div>
              <h1>Based on 1,234 reviews</h1>
            </div>
            <button className={classes.addReviewButton}>add your review</button>
          </div>
          <div className={classes.gameProgressBars}>
            <div className={classes.progressBarContainer}>
              <Star className={classes.starIcon} />
              <ProgressBar value={70} /> <h1>70%</h1>
            </div>{" "}
            <div className={classes.progressBarContainer}>
              <Star className={classes.starIcon} />
              <ProgressBar value={12} />
              <h1>12%</h1>
            </div>{" "}
            <div className={classes.progressBarContainer}>
              <Star className={classes.starIcon} />
              <ProgressBar value={9} />
              <h1>9%</h1>
            </div>{" "}
            <div className={classes.progressBarContainer}>
              <Star className={classes.starIcon} />
              <ProgressBar value={5} />
              <h1>5%</h1>
            </div>{" "}
            <div className={classes.progressBarContainer}>
              <Star className={classes.starIcon} />
              <ProgressBar value={4} />
              <h1>4%</h1>
            </div>
          </div>
        </div>
        <div className={classes.usersReviews}>
          <div className={classes.userReview}>
            <div className={classes.userReviewProfileCard}>
              <img
                src="/gatin.jfif"
                alt="Descrição"
                className={classes.userProfileImage}
              />
              <h2>Mariana Fernandes</h2>
            </div>
            <div className={classes.userReviewContentCard}>
              <p>Posted on: January 14, 2026</p>
              <span>
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
              </span>
              <h1>Excelente, mas com ressalvas</h1>
              <p>
                A ambientação e a jogabilidade são incríveis, passei horas presa
                no jogo desde o primeiro minuto. No entanto, dou quatro estrelas
                porque encontrei alguns bugs visuais nas missões secundárias que
                interromperam meu progresso, embora nada grave que estrague a
                experiência completa.
              </p>
            </div>
          </div>

          {/* Review 2: 3 Estrelas */}
          <div className={classes.userReview}>
            <div className={classes.userReviewProfileCard}>
              <img
                src="/gatin.jfif"
                alt="Descrição"
                className={classes.userProfileImage}
              />
              <h2>Carlos Mendoza</h2>
            </div>
            <div className={classes.userReviewContentCard}>
              <p>Posted on: November 08, 2025</p>
              <span>
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
              </span>
              <h1>Divertido, mas bem repetitivo</h1>
              <p>
                O design das fases é muito bonito e a trilha sonora é uma
                verdadeira obra de arte. O problema é que, depois de umas dez
                horas de jogo, você sente que está fazendo exatamente a mesma
                coisa repetidamente. Eu recomendo se você encontrar em uma boa
                promoção como eu achei, mas não pelo preço cheio.
              </p>
            </div>
          </div>

          {/* Review 3: 5 Estrelas */}
          <div className={classes.userReview}>
            <div className={classes.userReviewProfileCard}>
              <img
                src="/gatin.jfif"
                alt="Descrição"
                className={classes.userProfileImage}
              />
              <h2>Ana Schmidt</h2>
            </div>
            <div className={classes.userReviewContentCard}>
              <p>Posted on: March 02, 2026</p>
              <span>
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
              </span>
              <h1>Uma obra-prima absoluta</h1>
              <p>
                Fazia anos que eu não me divertia tanto com uma história tão bem
                construída e personagens que te fazem ter empatia desde o
                começo. Graficamente é um espetáculo técnico e está otimizado
                com perfeição. Valeu cada centavo investido e já estou
                planejando começar minha segunda campanha para desbloquear todas
                as conquistas.
              </p>
            </div>
          </div>

          {/* Review 4: 2 Estrelas */}
          <div className={classes.userReview}>
            <div className={classes.userReviewProfileCard}>
              <img
                src="/gatin.jfif"
                alt="Descrição"
                className={classes.userProfileImage}
              />
              <h2>Lucas Silva</h2>
            </div>
            <div className={classes.userReviewContentCard}>
              <p>Posted on: September 19, 2025</p>
              <span>
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
              </span>
              <h1>Desempenho decepcionante</h1>
              <p>
                Estava com as expectativas muito altas devido ao marketing, mas
                infelizmente o desempenho atual está péssimo. Sofro com quedas
                constantes na taxa de quadros por segundo, mesmo deixando os
                gráficos no mínimo. A história parece ter potencial, mas não
                posso recomendar até que lancem uma atualização que corrija a
                otimização.
              </p>
            </div>
          </div>

          {/* Review 5: 5 Estrelas */}
          <div className={classes.userReview}>
            <div className={classes.userReviewProfileCard}>
              <img
                src="/gatin.jfif"
                alt="Descrição"
                className={classes.userProfileImage}
              />
              <h2>David Vance</h2>
            </div>
            <div className={classes.userReviewContentCard}>
              <p>Posted on: April 25, 2026</p>
              <span>
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
                <Star className={classes.starIcon} />
              </span>
              <h1>Superou as expectativas</h1>
              <p>
                Eu não esperava muito porque esse gênero geralmente não chama
                minha atenção, mas achei o jogo mecanicamente perfeito. Os
                comandos respondem super bem, o modo multijogador é
                incrivelmente divertido para jogar com os amigos e os
                desenvolvedores estão constantemente adicionando novos conteúdos
                gratuitos toda semana. Recomendo muito.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
