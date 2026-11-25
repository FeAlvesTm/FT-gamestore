import classes from "./CriticsRatingSection.module.css";
import { CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { useEffect, useState } from "react";
import {
  fetchGameCritics,
  type GameCriticsData,
} from "../../../../services/criticsReview";
import { CriticBadge } from "./criticbadge/CriticBadge";

interface CriticsRatingSectionProps {
  gameId: number;
  gameName: string;
}

export function CriticsRatingSection({
  gameId,
  gameName,
}: CriticsRatingSectionProps) {
  const [criticsData, setCriticsData] = useState<GameCriticsData | null>(null);

  useEffect(() => {
    if (!gameId) return;

    // Flag de cleanup: evita setState em componente já desmontado
    // (o StrictMode do React dispara o efeito duas vezes em dev)
    let ativo = true;

    fetchGameCritics(gameId, gameName)
      .then((data) => {
        if (ativo) setCriticsData(data);
      })
      .catch((err) => {
        console.error("Erro ao carregar dados de críticos:", err);
      });

    return () => {
      ativo = false;
    };
  }, [gameId, gameName]);

  if (!criticsData) return null;

  return (
    <section className={classes.criticsRatingSection}>
      <div className={classes.criticsRatings}>
        <div className={classes.criticsRatingsTitle}>
          <h1>Análise da crítica</h1>
          <div></div>
        </div>
        <div className={classes.criticsScores}>
          <div className={classes.criticsScoresItem}>
            <div className={classes.ratingCircle}>
              <CircularProgressbar
                value={criticsData.topCriticScore}
                text={String(criticsData.topCriticScore)}
              />
            </div>
            <span>Nota média da crítica</span>
          </div>
          <div className={classes.criticsScoresItem}>
            <div className={classes.ratingCircle}>
              <CircularProgressbar
                value={criticsData.recommendPercent}
                text={String(criticsData.recommendPercent)}
              />
            </div>
            <span>Recomendação</span>
          </div>
          <div className={classes.criticsScoresItem}>
            <CriticBadge score={criticsData.topCriticScore} />
            <span>Selo da crítica</span>
          </div>
        </div>
        <div className={classes.criticsCards}>
          {criticsData.reviews.map((review) => (
            <div
              key={`${review.veiculo}-${review.nota}`}
              className={classes.criticCard}
            >
              <div className={classes.criticCardTitle}>
                <h1>{review.veiculo}</h1>
                <p>{review.nota}</p>
              </div>
              <p className={classes.criticCardReview}>{review.texto}</p>
            </div>
          ))}
        </div>
        <p className={classes.criticsDisclaimer}>
          Resumo gerado por IA a partir do consenso da imprensa especializada.
        </p>
      </div>
    </section>
  );
}
